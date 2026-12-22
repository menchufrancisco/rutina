import { PoseOverlay } from "../web/ui/overlay.mjs";
import { CameraFeedback } from "../web/ui/feedback.mjs";
import { movementCue } from "../web/data/cues.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {
  canCalibrate,
  exercises,
  personalRanges,
  validPersonalRanges,
} from "../web/data/exercises.mjs";
import { routines } from "../web/data/routines.mjs";
import { FormAnalyzer, PersonalCalibration } from "../web/core/analyzer.mjs";
import { RepCycle } from "../web/core/cycle.mjs";
import { jointAngle } from "../web/core/geometry.mjs";
import { Session } from "../web/core/session.mjs";
import { diagram } from "../web/ui/diagrams.mjs";

test("biblioteca y esquemas completos", () => {
  for (const routine of Object.values(routines)) {
    for (const entry of routine.items) {
      const ex = exercises[entry.id];
      assert.ok(ex && ex.steps.length >= 3);
      assert.ok(entry.reps > 0 && entry.sets > 0);
      assert.match(diagram(ex.diagram, ex.view), /<svg/);
    }
  }
});
test("ángulos y ciclo completo con posiciones estables", () => {
  assert.equal(jointAngle({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 }), 90);
  const cycle = new RepCycle(exercises.squat);
  let count = 0;
  for (let t = 0; t < 2400; t += 50) {
    const a = t < 800 ? 170 : t < 1600 ? 90 : 170;
    if (cycle.update(a, t).counted) count++;
  }
  assert.equal(count, 1);
});
test("no cuenta recorrido parcial", () => {
  const cycle = new RepCycle(exercises.squat);
  let count = 0;
  for (let t = 0; t < 2400; t += 50)
    if (cycle.update(t < 800 ? 170 : t < 1600 ? 125 : 170, t).counted) count++;
  assert.equal(count, 0);
});
function pose(bottom = false) {
  const points = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
  for (const [shoulder, hip, knee, ankle, offset] of [
    [11, 23, 25, 27, 0],
    [12, 24, 26, 28, 0.01],
  ]) {
    points[shoulder] = { x: 0.48 + offset, y: 0.25, visibility: 1 };
    points[hip] = { x: 0.5 + offset, y: 0.45, visibility: 1 };
    points[knee] = { x: (bottom ? 0.68 : 0.5) + offset, y: bottom ? 0.58 : 0.65, visibility: 1 };
    points[ankle] = { x: (bottom ? 0.55 : 0.5) + offset, y: bottom ? 0.75 : 0.85, visibility: 1 };
    const heel = ankle === 27 ? 29 : 30,
      toe = ankle === 27 ? 31 : 32;
    points[heel] = { x: points[ankle].x - 0.02, y: points[ankle].y + 0.015, visibility: 1 };
    points[toe] = { x: points[ankle].x + 0.02, y: points[ankle].y + 0.02, visibility: 1 };
  }
  return points;
}
test("analizador cuenta una sentadilla y exige visibilidad", () => {
  const a = new FormAnalyzer(exercises.squat);
  let count = 0;
  for (let t = 0; t < 3600; t += 50) {
    const result = a.update(pose(t >= 1200 && t < 2400), 1000, 1000, t);
    if (result.counted) count++;
  }
  assert.equal(count, 1);
  const hidden = pose();
  hidden[25].visibility = 0;
  hidden[26].visibility = 0;
  assert.equal(a.update(hidden, 1000, 1000, 3700).value, null);
});
test("una pérdida de seguimiento descarta el ciclo", () => {
  const a = new FormAnalyzer(exercises.squat);
  let count = 0;
  for (let t = 0; t < 3600; t += 50) {
    const p = t === 2250 ? null : pose(t >= 1200 && t < 2400);
    if (a.update(p, 1000, 1000, t).counted) count++;
  }
  assert.equal(count, 0);
});
test("series, descanso y final de rutina", () => {
  const s = new Session("biceps");
  s.start();
  for (let i = 0; i < 10; i++) s.record(1000);
  assert.equal(s.phase, "rest");
  assert.equal(s.current.done, 1);
  s.continue();
  s.start();
  for (let i = 0; i < 10; i++) s.record(2000);
  s.continue();
  assert.equal(s.current.id, "hammer");
  for (let set = 0; set < 2; set++) {
    s.start();
    for (let i = 0; i < 10; i++) s.record(3000);
    if (s.phase === "rest") s.continue();
  }
  assert.equal(s.phase, "complete");
  assert.ok(s.finished);
});

test("una regla incumplida identifica la articulación en rojo", () => {
  const analyzer = new FormAnalyzer(exercises.squat, "left");
  const bad = pose(true);
  bad[11] = { x: 0.7, y: 0.5, visibility: 1 };
  bad[12] = { x: 0.71, y: 0.5, visibility: 1 };
  const result = analyzer.update(bad, 1000, 1000, 0);
  assert.equal(result.state, "error");
  assert.ok(result.marks.includes(23));
  assert.equal(result.counted, false);
});
test("una vista insuficiente no acusa un error de postura", () => {
  const result = new FormAnalyzer(exercises.squat).update(null, 1000, 1000, 0);
  assert.equal(result.state, "unknown");
  assert.deepEqual(result.marks, []);
});
test("un recorrido parcial genera aviso al regresar", () => {
  const cycle = new RepCycle(exercises.squat);
  const events = [];
  for (let t = 0; t < 2400; t += 50) {
    const result = cycle.update(t < 800 ? 170 : t < 1600 ? 125 : 170, t);
    if (result.rejected) events.push(result.rejected);
  }
  assert.equal(events.length, 1);
  assert.match(events[0], /corto|incompleto/);
});

test("el aviso cambia de color en el texto sin marcar el esqueleto", () => {
  const element = { dataset: {}, textContent: "", hidden: true };
  const feedback = new CameraFeedback(element);
  feedback.show("tracking", "Baja con control");
  feedback.update("error", "Alinea hombros y cadera", 0);
  feedback.update("error", "Alinea hombros y cadera", 200);
  assert.equal(element.dataset.state, "error");
  assert.equal(element.textContent, "Alinea hombros y cadera");
  feedback.hide();
  assert.equal(element.hidden, true);

  const fills = [];
  const ctx = {
    clearRect() {},
    beginPath() {},
    arc() {},
    fill() {
      fills.push(this.fillStyle);
    },
  };
  const canvas = { width: 640, height: 480, getContext: () => ctx };
  new PoseOverlay(canvas, []).draw([{ x: 0.5, y: 0.5, visibility: 1 }]);
  assert.deepEqual(fills, ["#fff"]);
});

test("las indicaciones cambian con la fase", () => {
  assert.equal(movementCue("squat", "end"), "Baja con control");
  assert.equal(movementCue("squat", "return"), "Sube con control");
});

test("un fallo de postura interrumpe la repetición en curso", () => {
  const analyzer = new FormAnalyzer(exercises.squat, "left");
  let count = 0;
  for (let t = 0; t < 3600; t += 50) {
    const points = pose(t >= 1200 && t < 2400);
    if (t >= 1800 && t < 2300) {
      points[11] = { x: 0.7, y: 0.5, visibility: 1 };
      points[12] = { x: 0.71, y: 0.5, visibility: 1 };
    }
    if (analyzer.update(points, 1000, 1000, t).counted) count++;
  }
  assert.equal(count, 0);
});

test("la sentadilla avisa al invertir un recorrido corto antes de llegar arriba", () => {
  const cycle = new RepCycle(exercises.squat);
  for (let t = 0; t <= 300; t += 50) cycle.update(170, t);
  cycle.update(145, 400);
  cycle.update(130, 500);
  const result = cycle.update(140, 600);
  assert.match(result.rejected, /corto/);
  assert.equal(result.counted, false);
});

test("solo descarta por mala postura sostenida más de 250 ms", () => {
  const config = {
    ...exercises.squat,
    smoothingMs: 1,
    earlyRangeWarning: false,
    checks: [{ metric: { type: "vertical", joints: ["shoulder", "hip"] }, min: 0.9 }],
  };
  function run(badFrom, badUntil) {
    const analyzer = new FormAnalyzer(config, "left");
    let count = 0;
    for (let t = 0; t <= 2400; t += 50) {
      const points = pose(t >= 800 && t < 1600);
      if (t >= badFrom && t < badUntil) {
        points[11] = { x: 0.7, y: 0.25, visibility: 1 };
        points[12] = { x: 0.71, y: 0.25, visibility: 1 };
      }
      if (analyzer.update(points, 1000, 1000, t).counted) count++;
    }
    return count;
  }
  assert.equal(run(1000, 1250), 1);
  assert.equal(run(1000, 1300), 0);
  // Si el ciclo termina durante el aviso, espera a que la postura se recupere.
  assert.equal(run(1600, 1850), 1);
  assert.equal(run(1600, 1900), 0);
});

test("calibra una sentadilla de 120 grados y luego la cuenta", () => {
  function kneePose(degrees) {
    const points = pose();
    const radians = (degrees * Math.PI) / 180;
    for (const [knee, ankle, heel, toe, offset] of [
      [25, 27, 29, 31, 0],
      [26, 28, 30, 32, 0.01],
    ]) {
      const x = points[knee].x + Math.sin(radians) * 0.2;
      const y = points[knee].y - Math.cos(radians) * 0.2;
      points[ankle] = { x, y, visibility: 1 };
      points[heel] = { x: x - 0.02, y: y + 0.015, visibility: 1 };
      points[toe] = { x: x + 0.02, y: y + 0.02, visibility: 1 };
    }
    return points;
  }
  const base = { ...exercises.squat, smoothingMs: 1 };
  const measurement = new FormAnalyzer(base, "left", true);
  const calibration = new PersonalCalibration(base);
  let time = 0;
  function frame(angle) {
    calibration.observe(measurement.update(kneePose(angle), 1000, 1000, time), time);
    time += 50;
  }
  for (let rep = 0; rep < 3; rep++) {
    for (let i = 0; i < 10; i++) frame(170);
    for (let i = 1; i <= 10; i++) frame(170 - i * 5);
    for (let i = 0; i < 3; i++) frame(120);
    for (let i = 1; i <= 10; i++) frame(120 + i * 5);
  }
  assert.equal(calibration.complete, true);
  const ranges = personalRanges(base, calibration.repetitions);
  assert.ok(validPersonalRanges(base, ranges));
  assert.ok(ranges.end[0] <= 120 && ranges.end[1] >= 120);
  const analyzer = new FormAnalyzer({ ...base, ...ranges }, "left");
  let count = 0;
  for (let i = 0; i < 80; i++) {
    const angle = i < 20 || i >= 50 ? 170 : 120;
    if (analyzer.update(kneePose(angle), 1000, 1000, i * 50).counted) count++;
  }
  assert.equal(count, 1);
});

test("los límites personales respetan el tope y excluyen métricas sin grados", () => {
  assert.equal(canCalibrate(exercises.squatFront), false);
  assert.equal(personalRanges(exercises.squatFront, []), null);
  assert.equal(validPersonalRanges(exercises.squat, { start: [129, 180], end: [75, 110] }), false);
});
