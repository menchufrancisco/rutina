import { PoseLandmarker } from "./vendor/mediapipe/vision_bundle.mjs";
import { PoseCamera } from "./services/camera.mjs";
import { FormAnalyzer } from "./core/analyzer.mjs";
import { Session } from "./core/session.mjs";
import { routines } from "./data/routines.mjs";
import { PoseOverlay } from "./ui/overlay.mjs";
import { CameraFeedback } from "./ui/feedback.mjs";
import { MirrorView } from "./ui/mirror.mjs";
import { movementCue } from "./data/cues.mjs";
import { RoutineGuide } from "./ui/guide.mjs";
import { element as el, text, analysisStatus } from "./ui/dom.mjs";

const session = new Session();
let analyzer = new FormAnalyzer(session.exercise, session.trackedSide);
let lastWidth = 0,
  lastHeight = 0;
const canvas = el("overlay");
const overlay = new PoseOverlay(canvas, PoseLandmarker.POSE_CONNECTIONS);
const feedback = new CameraFeedback(el("cameraFeedback"));
const camera = new PoseCamera(el("video"), onFrame, onCameraError);
const mirror = new MirrorView(
  session,
  () => {
    session.pause();
    resetAnalysis();
    guide.render();
  },
  () => handleSessionAction(true),
);
const guide = new RoutineGuide(
  session,
  () => camera.active,
  (index) => {
    session.selectExercise(index);
    resetAnalysis();
    guide.render();
  },
);

function resetAnalysis() {
  analyzer = new FormAnalyzer(session.exercise, session.trackedSide);
  text("angle", "—");
  overlay.clear();
}
function onFrame({ pose, width, height, time }) {
  if (width !== lastWidth || height !== lastHeight) {
    canvas.width = width;
    canvas.height = height;
    lastWidth = width;
    lastHeight = height;
    resetAnalysis();
  }
  text("person", pose ? "Detectada" : "Sin detectar");
  text("points", pose ? pose.filter((p) => (p.visibility ?? 0) >= 0.5).length : 0);
  if (session.phase === "active") {
    const result = analyzer.update(pose, width, height, time);
    const cue =
      result.state === "tracking"
        ? result.counted
          ? "Repetición válida"
          : movementCue(session.exercise.diagram, result.phase)
        : result.message;
    feedback.update(result.state, cue, time);
    text(
      "angle",
      result.value === null
        ? "—"
        : Math.round(result.value) + (session.exercise.metric.unit ?? "°"),
    );
    analysisStatus(
      result.state,
      result.state === "calibrating"
        ? "Calibrando postura"
        : result.counted
          ? "Repetición registrada"
          : result.state === "error"
            ? "Revisa la postura"
            : result.state === "unknown"
              ? "Vista insuficiente"
              : "Seguimiento",
      result.message,
    );
    if (result.counted) {
      session.record(Date.now());
      guide.render();
      mirror.render();
      if (session.phase !== "active") resetAnalysis();
    }
  } else {
    text("angle", "—");
    feedback.show(
      "idle",
      session.phase === "rest" ? "Descansa" : pose ? "Inicia la serie" : "Entra en cámara",
    );
    analysisStatus(
      "idle",
      pose ? "Persona detectada" : "Buscando persona",
      session.phase === "rest"
        ? "Descansa antes de la siguiente serie."
        : "Inicia una serie para evaluar la postura.",
    );
  }
  overlay.draw(pose, el("skeleton").checked);
}
function describeError(error) {
  if (error.name === "NotAllowedError") return "Revisa los permisos de cámara del sitio.";
  if (error.name === "NotFoundError") return "No se encontró una cámara disponible.";
  const detail = error.message || "";
  if (/webgl|activeTexture|gl context/i.test(detail))
    return "Habilita WebGL o prueba otro navegador.";
  return detail || "No se pudo procesar la imagen.";
}
function showStopped() {
  mirror.exit();
  el("picture").hidden = true;
  feedback.hide();
  el("placeholder").hidden = false;
  text("cameraBadge", "Inactiva");
  text("person", "—");
  text("points", "—");
  el("start").disabled = false;
  el("stop").disabled = true;
  el("expand").disabled = true;
  if (document.fullscreenElement === el("cameraStage")) document.exitFullscreen().catch(() => {});
  el("modelChoice").disabled = false;
  session.pause();
  resetAnalysis();
  guide.render();
}
function onCameraError(error) {
  showStopped();
  analysisStatus("unknown", "Error de análisis", describeError(error));
}
el("start").addEventListener("click", async () => {
  el("start").disabled = true;
  el("modelChoice").disabled = true;
  analysisStatus("idle", "Iniciando", "Solicitando cámara y cargando el modelo local.");
  try {
    if (!(await camera.start(el("modelChoice").value))) return;
    el("picture").hidden = false;
    el("placeholder").hidden = true;
    text("cameraBadge", "Activa");
    el("stop").disabled = false;
    el("expand").disabled = !document.fullscreenEnabled;
    guide.progress();
  } catch (error) {
    showStopped();
    analysisStatus("unknown", "No se pudo iniciar", describeError(error));
  }
});
el("stop").addEventListener("click", () => {
  camera.stop();
  showStopped();
  analysisStatus("idle", "En espera", "Autoriza la cámara para comenzar.");
});
el("expand").addEventListener("click", () => {
  if (camera.active) mirror.enter();
});
for (const [id, routine] of Object.entries(routines)) {
  const option = document.createElement("option");
  option.value = id;
  option.textContent = routine.name;
  el("routine").append(option);
}
el("routine").value = session.routine;
const hasProgress = () =>
  session.phase === "active" || session.items.some((i) => i.done || i.repsDone);
el("routine").addEventListener("change", () => {
  const id = el("routine").value;
  if (
    hasProgress() &&
    !window.confirm("Cambiar de rutina reiniciará el progreso actual. ¿Continuar?")
  ) {
    el("routine").value = session.routine;
    return;
  }
  session.selectRoutine(id);
  resetAnalysis();
  guide.render();
});
el("reset").addEventListener("click", () => {
  if (hasProgress() && !window.confirm("¿Reiniciar el progreso de esta rutina?")) return;
  session.selectRoutine(session.routine);
  resetAnalysis();
  guide.render();
});
el("squatView").addEventListener("change", () => {
  session.setSquatView(el("squatView").value);
  resetAnalysis();
  guide.render();
});
el("variant").addEventListener("change", () => {
  session.setVariant(el("variant").value);
  resetAnalysis();
  guide.render();
});
function handleSessionAction(inMirror) {
  if (session.phase === "active") session.pause();
  else if (session.phase === "rest") {
    session.continue();
    if (inMirror) session.start();
  } else if (camera.active) session.start();
  resetAnalysis();
  guide.render();
  mirror.render();
  if (!inMirror && session.phase === "active") mirror.enter();
}
el("sessionAction").addEventListener("click", () => handleSessionAction(false));
document.addEventListener("visibilitychange", () => {
  if (document.hidden && session.phase === "active") {
    session.pause();
    resetAnalysis();
    guide.render();
  }
});
window.addEventListener("pagehide", () => camera.dispose());
setInterval(() => {
  if (session.phase === "rest") {
    guide.progress();
    if (mirror.active) mirror.render();
  }
}, 250);
guide.render();
