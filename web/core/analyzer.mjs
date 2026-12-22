import { estimateView, readSide, markedJoints } from "./geometry.mjs";
import { RepCycle } from "./cycle.mjs";

function ruleMessage(metric) {
  const center = metric.joints[1];
  if (metric.type === "vertical") return "Ajusta la inclinación del tronco.";
  if (metric.joints.join(",") === "shoulder,hip,ankle") return "Alinea el tronco y las piernas.";
  return (
    {
      knee: "Ajusta la flexión de la rodilla.",
      hip: "Ajusta la posición de la cadera.",
      elbow: "Ajusta la flexión del codo.",
      shoulder: "Ajusta la posición del brazo.",
    }[center] ?? "Ajusta la postura según el ejemplo."
  );
}

export class FormAnalyzer {
  constructor(config, preferredSide = null) {
    this.config = config;
    this.preferredSide = preferredSide;
    this.reset();
  }
  reset() {
    this.cycle = new RepCycle(this.config);
    this.side = null;
    this.filtered = {};
    this.lastTime = null;
    this.notice = null;
    this.reference = null;
    this.referenceSince = null;
    this.referenceSamples = 0;
    this.referenceSum = {};
  }
  clearReferenceSamples() {
    this.referenceSince = null;
    this.referenceSamples = 0;
    this.referenceSum = {};
  }
  unavailable(message) {
    this.reset();
    return { state: "unknown", message, value: null, counted: false, marks: [] };
  }
  update(landmarks, width, height, time) {
    if (!landmarks) return this.unavailable("Entra en el campo de la cámara.");
    const ratio = estimateView(landmarks, width, height);
    if (
      !Number.isFinite(ratio) ||
      (this.config.view === "side"
        ? ratio > (this.config.maxViewRatio ?? 0.85)
        : ratio < (this.config.minViewRatio ?? 0.65))
    )
      return this.unavailable(
        this.config.view === "side" ? "Colócate de perfil." : "Colócate de frente.",
      );

    const readings = Object.fromEntries(
      ["left", "right"].map((side) => [
        side,
        readSide(side, landmarks, this.config, width, height),
      ]),
    );
    let sides;
    if (this.config.view === "front") {
      if (!readings.left || !readings.right)
        return this.unavailable("Muestra ambos lados del cuerpo.");
      sides = ["left", "right"];
    } else {
      if (this.side && !readings[this.side]) this.reset();
      if (!this.side) {
        this.side =
          ["left", "right"]
            .filter((s) => readings[s] && (!this.preferredSide || s === this.preferredSide))
            .sort((a, b) => readings[b].score - readings[a].score)[0] ?? null;
      }
      if (!this.side) return this.unavailable("Muestra el lado trabajado.");
      sides = [this.side];
    }

    const dt = this.lastTime === null ? 0 : Math.max(0, time - this.lastTime);
    if (dt > 500) {
      this.cycle.reset();
      this.filtered = {};
      this.notice = null;
      this.reference = null;
      this.referenceSince = null;
      this.referenceSamples = 0;
      this.referenceSum = {};
    }
    const alpha = 1 - Math.exp(-dt / (this.config.smoothingMs ?? 100));
    for (const side of sides) {
      const raw = readings[side].values,
        previous = this.filtered[side];
      this.filtered[side] = previous
        ? raw.map((v, i) => previous[i] + alpha * (v - previous[i]))
        : raw;
    }
    this.lastTime = time;
    const value = sides.reduce((sum, s) => sum + this.filtered[s][0], 0) / sides.length;
    const issues = [];
    if (sides.length === 2 && Math.abs(this.filtered.left[0] - this.filtered.right[0]) > 25) {
      issues.push({
        message: "Revisa la simetría de ambos lados.",
        marks: markedJoints(this.config.metric, sides),
      });
    }
    this.config.checks.forEach((check, i) => {
      const failed = sides.filter((side) => {
        const measurement = this.filtered[side][i + 1];
        if (measurement < (check.min ?? -Infinity) || measurement > (check.max ?? Infinity))
          return true;
        if (!this.reference) return false;
        const delta = measurement - this.reference[side][i];
        return (
          (check.maxDelta !== undefined && delta > check.maxDelta) ||
          (check.maxAbsDelta !== undefined && Math.abs(delta) > check.maxAbsDelta)
        );
      });
      if (failed.length)
        issues.push({
          message: check.message ?? ruleMessage(check.metric),
          marks: markedJoints(check.metric, failed),
        });
    });
    if (issues.length) {
      this.cycle.reset();
      this.notice = null;
      if (!this.reference) this.clearReferenceSamples();
      return {
        state: "error",
        message: issues[0].message,
        value,
        counted: false,
        marks: [...new Set(issues.flatMap((issue) => issue.marks))],
      };
    }

    const needsReference = this.config.checks.some(
      (c) => c.maxDelta !== undefined || c.maxAbsDelta !== undefined,
    );
    if (needsReference && !this.reference) {
      const inStart = value >= this.config.start[0] && value <= this.config.start[1];
      if (!inStart) this.clearReferenceSamples();
      else {
        if (this.referenceSince === null) this.referenceSince = time;
        this.referenceSamples++;
        for (const side of sides) {
          const values = this.filtered[side].slice(1);
          const sum = this.referenceSum[side] ?? values.map(() => 0);
          this.referenceSum[side] = sum.map((v, i) => v + values[i]);
        }
        if (time - this.referenceSince >= 300) {
          this.reference = Object.fromEntries(
            sides.map((side) => [
              side,
              this.referenceSum[side].map((v) => v / this.referenceSamples),
            ]),
          );
        }
      }
      if (!this.reference)
        return {
          state: "calibrating",
          message: "Mantén la posición inicial.",
          value,
          counted: false,
          marks: [],
        };
    }

    const event = this.cycle.update(value, time);
    if (event.rejected) this.notice = { message: event.rejected, until: time + 1200 };
    if (event.counted) this.notice = null;
    if (this.notice && time < this.notice.until && !event.counted) {
      return {
        state: "error",
        message: this.notice.message,
        value,
        counted: false,
        marks: markedJoints(this.config.metric, sides),
      };
    }
    this.notice = null;
    return {
      state: "tracking",
      message: event.counted ? "Repetición registrada" : this.cycle.hint,
      value,
      phase: this.cycle.phase,
      counted: event.counted,
      marks: [],
    };
  }
}
