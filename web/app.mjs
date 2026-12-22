import { PoseLandmarker } from "./vendor/mediapipe/vision_bundle.mjs";
import { PoseCamera } from "./services/camera.mjs";
import { FormAnalyzer, PersonalCalibration } from "./core/analyzer.mjs";
import { canCalibrate, personalRanges, validPersonalRanges } from "./data/exercises.mjs";
import { Session } from "./core/session.mjs";
import { routines } from "./data/routines.mjs";
import { PoseOverlay } from "./ui/overlay.mjs";
import { CameraFeedback } from "./ui/feedback.mjs";
import { MirrorView } from "./ui/mirror.mjs";
import { LocalSpanishVoice } from "./ui/voice.mjs";
import { movementCue } from "./data/cues.mjs";
import { RoutineGuide } from "./ui/guide.mjs";
import { element as el, text, analysisStatus } from "./ui/dom.mjs";

const session = new Session();
const calibrationStorageKey = "rutina.personalCalibration.v1";
let calibration = null;
let pendingMirrorRest = null;
const voice = new LocalSpanishVoice((status) => text("voiceStatus", status));
el("voice").addEventListener("change", (event) => voice.setEnabled(event.target.checked));
function readCalibrations() {
  try {
    const stored = JSON.parse(localStorage.getItem(calibrationStorageKey) || "{}");
    return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  } catch {
    return {};
  }
}
let calibrations = readCalibrations();
function calibrationKey() {
  return session.current.id + ":" + session.exercise.view;
}
function effectiveExercise() {
  const base = session.exercise;
  const ranges = calibrations[calibrationKey()];
  return !calibration && validPersonalRanges(base, ranges) ? { ...base, ...ranges } : base;
}
function saveCalibrations(next) {
  try {
    localStorage.setItem(calibrationStorageKey, JSON.stringify(next));
    calibrations = next;
    return true;
  } catch {
    return false;
  }
}
function refreshCalibrationControls(message = "") {
  const supported = canCalibrate(session.exercise);
  el("startCalibration").disabled = !supported || !camera.active || !!calibration;
  const saved = validPersonalRanges(session.exercise, calibrations[calibrationKey()]);
  el("resetCalibration").disabled = !saved || !!calibration;
  text(
    "calibrationStatus",
    message ||
      (!supported
        ? "Calibración disponible solo para métricas en grados."
        : saved
          ? "Calibración personal guardada."
          : "Sin calibración personal."),
  );
}
const diagnostic = {
  enabled: false,
  samples: [],
  previousTime: null,
  fps: 0,
  lastRejection: null,
};

function recordDiagnostic(time, result) {
  if (!diagnostic.enabled) return;
  const dt = diagnostic.previousTime === null ? 0 : time - diagnostic.previousTime;
  diagnostic.previousTime = time;
  if (dt > 0) {
    const fps = 1000 / dt;
    diagnostic.fps = diagnostic.fps ? diagnostic.fps * 0.85 + fps * 0.15 : fps;
  }
  if (result?.lastRejection) diagnostic.lastRejection = result.lastRejection;
  const sample = {
    timestamp: new Date().toISOString(),
    exercise: session.exercise.name,
    angle: result?.value ?? null,
    unit: session.exercise.metric.unit ?? "°",
    fps: Math.round(diagnostic.fps * 10) / 10,
    phase: result?.phase ?? session.phase,
    state: result?.state ?? session.phase,
    lastRejection: diagnostic.lastRejection,
    counted: result?.counted ?? false,
  };
  diagnostic.samples.push(sample);
  if (diagnostic.samples.length > 3000) diagnostic.samples.shift();
  el("diagnosticOverlay").textContent =
    `Ángulo: ${sample.angle === null ? "—" : Math.round(sample.angle) + sample.unit}
` +
    `FPS: ${sample.fps}
Fase: ${sample.phase}
Último rechazo: ${sample.lastRejection ?? "—"}`;
  el("downloadDiagnostic").disabled = false;
}
let analyzer = new FormAnalyzer(effectiveExercise(), session.trackedSide);
let lastWidth = 0,
  lastHeight = 0;
el("diagnostic").addEventListener("change", (event) => {
  diagnostic.enabled = event.target.checked;
  el("diagnosticOverlay").hidden = !diagnostic.enabled;
  if (diagnostic.enabled) {
    diagnostic.samples = [];
    diagnostic.previousTime = null;
    diagnostic.fps = 0;
    diagnostic.lastRejection = null;
    el("diagnosticOverlay").textContent = "Esperando cámara…";
    el("downloadDiagnostic").disabled = true;
  }
});
el("downloadDiagnostic").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(diagnostic.samples, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "rutina-diagnostico.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
const canvas = el("overlay");
const overlay = new PoseOverlay(canvas, PoseLandmarker.POSE_CONNECTIONS);
const feedback = new CameraFeedback(el("cameraFeedback"));
const camera = new PoseCamera(el("video"), onFrame, onCameraError);
const mirror = new MirrorView(
  session,
  () => {
    pendingMirrorRest = null;
    const cancelled = !!calibration;
    calibration = null;
    session.pause();
    resetAnalysis();
    guide.render();
    if (cancelled) refreshCalibrationControls("Calibración cancelada.");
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
  analyzer = new FormAnalyzer(effectiveExercise(), session.trackedSide, !!calibration);
  refreshCalibrationControls();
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
  let result = null;
  if (session.phase === "active" || calibration) {
    result = analyzer.update(pose, width, height, time);
    if (calibration) {
      calibration.observe(result, time);
      const count = calibration.repetitions.length;
      if (calibration.complete) {
        const ranges = personalRanges(session.exercise, calibration.repetitions);
        const next = { ...calibrations, [calibrationKey()]: ranges };
        const saved = validPersonalRanges(session.exercise, ranges) && saveCalibrations(next);
        calibration = null;
        mirror.exit();
        resetAnalysis();
        guide.render();
        refreshCalibrationControls(
          saved ? "Calibración guardada." : "No se pudo guardar la calibración.",
        );
        return;
      }
      text("mirrorCount", count);
      el("mirrorProgress").style.width = (count / 3) * 100 + "%";
      feedback.update(
        result.state,
        result.state === "error" || result.state === "unknown"
          ? result.message
          : "Calibración " + count + "/3",
        time,
      );
      recordDiagnostic(time, result);
      overlay.draw(pose, el("skeleton").checked);
      return;
    }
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
      if (session.phase === "rest" || session.phase === "complete") {
        voice.announce("Repetición " + session.current.reps + ". Serie terminada.");
        if (session.phase === "rest" && mirror.active && session.current.done < session.current.sets) {
          pendingMirrorRest = { item: session.current, until: session.restUntil };
        }
      } else {
        voice.announce("Repetición " + session.current.repsDone);
      }
      guide.render();
      mirror.render();
      if (session.phase !== "active") resetAnalysis();
    } else if (result.state === "error" && !result.transient) {
      voice.error(result.message, time);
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
  recordDiagnostic(time, result);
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
  pendingMirrorRest = null;
  mirror.exit();
  el("picture").hidden = true;
  feedback.hide();
  el("diagnosticOverlay").hidden = true;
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
    el("diagnosticOverlay").hidden = !diagnostic.enabled;
    diagnostic.previousTime = null;
    el("placeholder").hidden = true;
    text("cameraBadge", "Activa");
    el("stop").disabled = false;
    el("expand").disabled = !document.fullscreenEnabled;
    guide.progress();
    refreshCalibrationControls();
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
el("startCalibration").addEventListener("click", () => {
  if (!camera.active || calibration || !canCalibrate(session.exercise)) return;
  session.pause();
  calibration = new PersonalCalibration(session.exercise);
  resetAnalysis();
  mirror.enter();
  text("mirrorExercise", "Calibración · " + session.exercise.name);
  text("mirrorSet", "Mantén el inicio y completa 3 recorridos de ida y vuelta");
  text("mirrorCount", "0");
  text("mirrorTarget", "de 3");
  el("mirrorProgress").style.width = "0%";
  el("mirrorAction").disabled = true;
});
el("resetCalibration").addEventListener("click", () => {
  const next = { ...calibrations };
  delete next[calibrationKey()];
  const saved = saveCalibrations(next);
  resetAnalysis();
  refreshCalibrationControls(saved ? "Calibración restablecida." : "No se pudo guardar el cambio.");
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
  pendingMirrorRest = null;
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
  if (document.hidden) pendingMirrorRest = null;
  if (document.hidden && session.phase === "active") {
    session.pause();
    resetAnalysis();
    guide.render();
  }
});
window.addEventListener("pagehide", () => camera.dispose());
setInterval(() => {
  if (session.phase === "rest") {
    if (pendingMirrorRest && Date.now() >= pendingMirrorRest.until) {
      const rest = pendingMirrorRest;
      pendingMirrorRest = null;
      if (
        mirror.active && camera.active && !document.hidden && !calibration &&
        session.current === rest.item && session.restUntil === rest.until &&
        session.current.done < session.current.sets
      ) {
        session.continue();
        if (session.current === rest.item) session.start();
        resetAnalysis();
        guide.render();
        mirror.render();
      }
    }
    guide.progress();
    if (mirror.active) mirror.render();
  }
}, 250);
guide.render();

refreshCalibrationControls();
