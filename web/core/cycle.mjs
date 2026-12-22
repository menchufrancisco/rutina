const inside = (value, [min, max]) => value >= min && value <= max;

// Una repetición necesita inicio estable, extremo estable y regreso estable.
export class RepCycle {
  constructor(config) {
    this.config = config;
    this.reset();
  }
  reset() {
    this.phase = "start";
    this.stableSince = null;
    this.departed = null;
    this.excursion = 0;
    this.bestProgress = 0;
  }
  update(value, time) {
    const result = this.advance(value, time);
    return { ...result, phase: this.phase };
  }
  advance(value, time) {
    const start = inside(value, this.config.start),
      end = inside(value, this.config.end);
    const result = { counted: false, rejected: null };
    if (this.phase === "end" && !start) {
      if (this.departed === null) this.departed = time;
      const [min, max] = this.config.start;
      this.excursion = Math.max(this.excursion, Math.max(min - value, value - max, 0));
    }
    // En la sentadilla, avisa al invertir el descenso antes de alcanzar profundidad.
    if (this.config.earlyRangeWarning && this.phase === "end" && this.departed !== null) {
      const startCenter = (this.config.start[0] + this.config.start[1]) / 2;
      const endCenter = (this.config.end[0] + this.config.end[1]) / 2;
      const direction = endCenter < startCenter ? -1 : 1;
      const boundary = direction < 0 ? this.config.start[0] : this.config.start[1];
      const progress = Math.max(0, direction * (value - boundary));
      this.bestProgress = Math.max(this.bestProgress, progress);
      if (!end && this.bestProgress >= 15 && this.bestProgress - progress >= 8) {
        this.reset();
        result.rejected = "Recorrido corto. Revisa la profundidad.";
        return result;
      }
    }
    if (this.departed !== null && time - this.departed > 20000) {
      this.reset();
      result.rejected = "El movimiento duró demasiado. Vuelve a la posición inicial.";
      return result;
    }
    if (this.phase === "end" && start && this.departed !== null) {
      const gap = Math.abs(
        (this.config.start[0] + this.config.start[1] - this.config.end[0] - this.config.end[1]) / 2,
      );
      if (this.excursion < Math.max(12, gap * 0.25)) {
        this.departed = null;
        this.excursion = 0;
        this.stableSince = null;
      } else {
        if (this.stableSince === null) this.stableSince = time;
        if (time - this.stableSince >= 160) {
          this.departed = null;
          this.excursion = 0;
          this.stableSince = null;
          result.rejected = "Recorrido incompleto. Alcanza el punto final antes de regresar.";
        }
        return result;
      }
    }
    const match = this.phase === "end" ? end : start;
    if (!match) {
      this.stableSince = null;
      return result;
    }
    if (this.stableSince === null) this.stableSince = time;
    if (time - this.stableSince < 160) return result;
    this.stableSince = null;
    if (this.phase === "start") {
      this.phase = "end";
      return result;
    }
    if (this.phase === "end") {
      this.phase = "return";
      return result;
    }
    if (this.departed !== null && time - this.departed >= 600) result.counted = true;
    else result.rejected = "Movimiento demasiado rápido. Repite con control.";
    this.phase = "end";
    this.departed = null;
    this.excursion = 0;
    this.bestProgress = 0;
    return result;
  }
  get hint() {
    return this.phase === "start"
      ? "Mantén la posición inicial"
      : this.phase === "end"
        ? "Alcanza el punto final"
        : "Regresa al inicio";
  }
}
