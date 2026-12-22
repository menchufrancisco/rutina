import { routines } from "../data/routines.mjs";
import { exercises, unilateral } from "../data/exercises.mjs";

export class Session {
  constructor(routine = "quads") {
    this.selectRoutine(routine);
  }
  selectRoutine(id) {
    if (!routines[id]) throw new Error("Rutina desconocida");
    this.routine = id;
    this.items = routines[id].items.map((item) => ({ ...item, done: 0, repsDone: 0 }));
    this.index = 0;
    this.phase = "idle";
    this.restUntil = 0;
    this.squatView = "side";
  }
  get current() {
    return this.items[this.index];
  }
  get exercise() {
    return exercises[
      this.current.id === "squat" && this.squatView === "front" ? "squatFront" : this.current.id
    ];
  }
  get finished() {
    return this.items.every((item) => item.done >= item.sets);
  }
  get trackedSide() {
    return unilateral.has(this.current.id)
      ? this.current.done % 2 === 0
        ? "left"
        : "right"
      : null;
  }
  get sideLabel() {
    return this.trackedSide === "left"
      ? "Izquierdo"
      : this.trackedSide === "right"
        ? "Derecho"
        : null;
  }
  selectExercise(index) {
    if (!this.items[index]) return;
    this.index = index;
    this.phase = this.finished ? "complete" : "idle";
    this.restUntil = 0;
  }
  setSquatView(view) {
    if (
      this.current.id !== "squat" ||
      !["side", "front"].includes(view) ||
      this.phase !== "idle" ||
      this.current.done ||
      this.current.repsDone
    )
      return;
    this.squatView = view;
  }
  setVariant(id) {
    if (
      !["pushup", "wallpush"].includes(id) ||
      !["pushup", "wallpush"].includes(this.current.id) ||
      this.phase !== "idle" ||
      this.current.done ||
      this.current.repsDone
    )
      return;
    this.current.id = id;
  }
  start() {
    if (this.phase === "idle" && this.current.done < this.current.sets) this.phase = "active";
  }
  pause() {
    if (this.phase === "active") this.phase = "idle";
  }
  record(time) {
    if (this.phase !== "active") return false;
    this.current.repsDone++;
    if (this.current.repsDone >= this.current.reps) {
      this.current.done++;
      this.current.repsDone = 0;
      if (this.finished) {
        this.phase = "complete";
        return true;
      }
      this.phase = "rest";
      this.restUntil = time + this.current.rest * 1000;
    }
    return true;
  }
  continue() {
    if (this.phase !== "rest") return;
    if (this.current.done >= this.current.sets) {
      const next = this.items.findIndex((item, i) => i > this.index && item.done < item.sets);
      this.index = next >= 0 ? next : this.items.findIndex((item) => item.done < item.sets);
    }
    this.phase = "idle";
    this.restUntil = 0;
  }
}
