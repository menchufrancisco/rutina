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
    this.lastRejection = null;
    this.reset();
  }
  reset() {
    this.cycle = new RepCycle(this.config);
    this.side = null;
    this.filtered = {};
    this.lastTime = null;
    this.notice = null;
    this.badSince = null;
    this.badRejected = false;
    this.pendingCount = false;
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
    const result = this.analyze(landmarks, width, height, time);
    if ((result.state === "error" && !result.transient) || result.state === "unknown") {
      this.lastRejection = result.message;
    }
    return { ...result, phase: this.cycle.phase, lastRejection: this.lastRejection };
  }
  analyze(landmarks, width, height, time) {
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
      this.badSince = null;
      this.badRejected = false;
      this.pendingCount = false;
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
    const needsReference = this.config.checks.some(
      (c) => c.maxDelta !== undefined || c.maxAbsDelta !== undefined,
    );
    if (issues.length) {
      if (this.badSince === null) this.badSince = time;
      this.notice = null;
      if (!this.reference) this.clearReferenceSamples();
      if (time - this.badSince > 250) {
        this.badRejected = true;
        this.pendingCount = false;
        this.cycle.reset();
      } else if (!this.badRejected && !this.pendingCount && (!needsReference || this.reference)) {
        // Mantén el ciclo, pero espera la recuperación antes de confirmar el conteo.
        this.pendingCount = this.cycle.update(value, time).counted;
      }
      return {
        state: "error",
        message: issues[0].message,
        value,
        counted: false,
        transient: !this.badRejected,
        marks: [...new Set(issues.flatMap((issue) => issue.marks))],
      };
    }

    if (this.badSince !== null) {
      const rejected = this.badRejected || time - this.badSince > 250;
      const counted = this.pendingCount;
      this.badSince = null;
      this.badRejected = false;
      this.pendingCount = false;
      if (rejected) {
        this.cycle.reset();
        return {
          state: "error",
          message: "Repetición descartada por postura sostenida.",
          value,
          counted: false,
          marks: [],
        };
      }
      if (counted) {
        return { state: "tracking", message: "Repetición registrada", value, counted: true, marks: [] };
      }
    }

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

// Solo acepta ciclos completos que el analizador haya validado.
export class PersonalCalibration {
  constructor(config) {
    this.config = config;
    this.repetitions = [];
    this.clearCycle();
  }
  clearCycle() {
    this.start = null;
    this.end = null;
  }
  observe(result) {
    if (result.state === "error" || result.state === "unknown") {
      if (!result.transient) this.clearCycle();
      return;
    }
    if (result.state !== "tracking" || !Number.isFinite(result.value)) return;
    const value = result.value;
    const { start, end } = this.config;
    const descending = start[0] + start[1] > end[0] + end[1];
    if (value >= start[0] && value <= start[1]) {
      this.start = this.start === null ? value :
        (descending ? Math.max(this.start, value) : Math.min(this.start, value));
    }
    if (value >= end[0] && value <= end[1]) {
      this.end = this.end === null ? value :
        (descending ? Math.min(this.end, value) : Math.max(this.end, value));
    }
    if (result.counted) {
      if (this.start !== null && this.end !== null) {
        this.repetitions.push({ start: this.start, end: this.end });
      }
      this.clearCycle();
    }
  }
  get complete() {
    return this.repetitions.length >= 3;
  }
}
