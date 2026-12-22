import { exercises, unilateral } from "../data/exercises.mjs";
import { routines } from "../data/routines.mjs";
import { diagram } from "./diagrams.mjs";
import { element as el, text } from "./dom.mjs";

export class RoutineGuide {
  constructor(session, cameraActive, onSelect) {
    this.session = session;
    this.cameraActive = cameraActive;
    this.onSelect = onSelect;
  }
  render() {
    const s = this.session,
      routine = routines[s.routine],
      item = s.current,
      ex = s.exercise;
    text("routineSummary", routine.name + " · " + routine.items.length + " ejercicios");
    el("exerciseList").replaceChildren(
      ...s.items.map((entry, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-current", String(index === s.index));
        const name = document.createElement("span"),
          count = document.createElement("small");
        name.textContent = exercises[entry.id].name;
        count.textContent = entry.done + "/" + entry.sets + " series";
        button.append(name, count);
        button.addEventListener("click", () => this.onSelect(index));
        return button;
      }),
    );
    text("exerciseName", ex.name);
    el("variantLabel").hidden = !["pushup", "wallpush"].includes(item.id);
    el("variant").value = item.id;
    el("variant").disabled = s.phase !== "idle" || !!item.done || !!item.repsDone;
    el("squatViewLabel").hidden = item.id !== "squat";
    el("squatView").value = s.squatView;
    el("squatView").disabled = s.phase !== "idle" || !!item.done || !!item.repsDone;
    text("measurementLabel", ex.metric.unit ? "Altura relativa" : "Ángulo estimado");
    text("view", ex.view === "side" ? "Cámara de perfil" : "Cámara de frente");
    text("equipment", ex.equipment);
    el("diagram").innerHTML = diagram(ex.diagram, ex.view);
    const steps = [...ex.steps];
    if (unilateral.has(item.id))
      steps.push("Trabaja el lado indicado en cada serie y colócalo hacia la cámara.");
    el("steps").replaceChildren(
      ...steps.map((step) => {
        const li = document.createElement("li");
        li.textContent = step;
        return li;
      }),
    );
    this.progress();
  }
  progress() {
    const s = this.session,
      item = s.current,
      side = s.sideLabel ? " · " + s.sideLabel : "";
    text("setLabel", "Serie " + Math.min(item.done + 1, item.sets) + "/" + item.sets + side);
    text("repLabel", item.repsDone + "/" + item.reps + " reps");
    el("progress").max = item.reps;
    el("progress").value = item.repsDone;
    const action = el("sessionAction");
    if (s.phase === "complete") {
      text("sessionMessage", "Rutina completada.");
      text("sessionAction", "Rutina completada");
      action.disabled = true;
    } else if (s.phase === "rest") {
      const seconds = Math.max(0, Math.ceil((s.restUntil - Date.now()) / 1000));
      text(
        "sessionMessage",
        seconds ? "Serie terminada. Descanso sugerido: " + seconds + " s." : "Descanso terminado.",
      );
      text("sessionAction", seconds ? "Omitir descanso" : "Continuar");
      action.disabled = false;
    } else if (s.phase === "active") {
      text("sessionMessage", "Seguimiento activo. Completa el recorrido y vuelve al inicio.");
      text("sessionAction", "Pausar serie");
      action.disabled = false;
    } else {
      const finished = item.done >= item.sets;
      text(
        "sessionMessage",
        finished
          ? "Ejercicio completado. Elige otro ejercicio."
          : this.cameraActive()
            ? "Prepara la postura e inicia la serie."
            : "Activa la cámara para iniciar la serie.",
      );
      text("sessionAction", item.repsDone ? "Reanudar serie" : "Iniciar serie");
      action.disabled = !this.cameraActive() || finished;
    }
  }
}
