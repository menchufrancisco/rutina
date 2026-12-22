import { element as el, text } from "./dom.mjs";

// La vista de entrenamiento mantiene la cámara y el conteo en primer plano.
export class MirrorView {
  constructor(session, onExit, onAction) {
    this.session = session;
    this.onExit = onExit;
    this.active = false;
    this.wasFullscreen = false;
    el("mirrorExit").addEventListener("click", () => this.exit());
    el("mirrorAction").addEventListener("click", onAction);
    document.addEventListener("fullscreenchange", () => {
      const fullscreen = document.fullscreenElement === el("cameraStage");
      if (this.wasFullscreen && !fullscreen && this.active) this.exit(false);
      this.wasFullscreen = fullscreen;
    });
  }

  enter() {
    if (this.active) return;
    this.active = true;
    document.body.classList.add("mirror-mode");
    el("mirrorCounter").hidden = false;
    el("mirrorControls").hidden = false;
    this.render();
    // Si el navegador no permite pantalla completa, se usa toda la ventana.
    if (document.fullscreenEnabled)
      el("cameraStage")
        .requestFullscreen()
        .catch(() => {});
  }

  exit(exitFullscreen = true) {
    if (!this.active) return;
    this.active = false;
    document.body.classList.remove("mirror-mode");
    el("mirrorCounter").hidden = true;
    el("mirrorControls").hidden = true;
    if (exitFullscreen && document.fullscreenElement === el("cameraStage"))
      document.exitFullscreen().catch(() => {});
    this.onExit();
  }

  render() {
    const s = this.session;
    const item = s.current;
    const count = s.phase === "rest" || s.phase === "complete" ? item.reps : item.repsDone;
    text("mirrorCount", count);
    text("mirrorTarget", "de " + item.reps);
    el("mirrorProgress").style.width = (100 * count) / item.reps + "%";
    text("mirrorExercise", s.exercise.name);
    text(
      "mirrorSet",
      "Serie " +
        Math.min(item.done + (s.phase === "rest" ? 0 : 1), item.sets) +
        "/" +
        item.sets +
        (s.sideLabel ? " · " + s.sideLabel : ""),
    );
    if (s.phase === "rest") {
      const seconds = Math.max(0, Math.ceil((s.restUntil - Date.now()) / 1000));
      text("mirrorSet", "Descanso · " + seconds + " s");
    }
    text(
      "mirrorAction",
      s.phase === "active"
        ? "Pausar"
        : s.phase === "rest"
          ? "Siguiente serie"
          : s.phase === "complete"
            ? "Rutina completada"
            : "Iniciar serie",
    );
    el("mirrorAction").disabled = s.phase === "complete";
  }
}
