export const LANDMARKS = {
  left: { shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27, heel: 29, toe: 31 },
  right: { shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28, heel: 30, toe: 32 },
};

export function jointAngle(a, b, c) {
  const u = [a.x - b.x, a.y - b.y],
    v = [c.x - b.x, c.y - b.y];
  const length = Math.hypot(...u) * Math.hypot(...v);
  if (length < 1e-6) return NaN;
  return (
    (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / length))) * 180) / Math.PI
  );
}

export function measure(metric, points) {
  if (metric.type === "angle") return jointAngle(...metric.joints.map((j) => points[j]));
  const [a, b] = metric.joints.map((j) => points[j]);
  if (metric.type === "footTilt") {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    return length > 5 ? (Math.atan2(b.y - a.y, Math.abs(b.x - a.x)) * 180) / Math.PI : NaN;
  }
  if (metric.type === "height") {
    const torso = Math.hypot(points.shoulder.x - a.x, points.shoulder.y - a.y);
    return torso > 10 ? (100 * (b.y - a.y)) / torso : NaN;
  }
  if (metric.type === "medial") {
    const { hip, knee, ankle, shoulder, centerX } = points;
    const dy = ankle.y - hip.y;
    const torso = Math.hypot(shoulder.x - hip.x, shoulder.y - hip.y);
    const inward = Math.sign(centerX - hip.x);
    if (Math.abs(dy) < 10 || torso < 10 || !inward) return NaN;
    const fraction = Math.max(0, Math.min(1, (knee.y - hip.y) / dy));
    const lineX = hip.x + fraction * (ankle.x - hip.x);
    return (inward * (knee.x - lineX)) / torso;
  }
  const length = Math.hypot(a.x - b.x, a.y - b.y);
  if (length < 1e-6) return NaN;
  const vertical = Math.abs(a.y - b.y) / length;
  return metric.type === "verticalAngle"
    ? (Math.acos(Math.min(1, vertical)) * 180) / Math.PI
    : vertical;
}

export function readSide(side, landmarks, config, width, height) {
  const map = LANDMARKS[side];
  const names = new Set([
    ...config.metric.joints,
    ...config.checks.flatMap((c) => c.metric.joints),
  ]);
  const points = {};
  let score = 1;
  for (const name of names) {
    const p = landmarks[map[name]];
    if (
      !p ||
      (p.visibility ?? 0) < 0.55 ||
      !Number.isFinite(p.x) ||
      !Number.isFinite(p.y) ||
      p.x < 0 ||
      p.x > 1 ||
      p.y < 0 ||
      p.y > 1
    )
      return null;
    points[name] = { x: p.x * width, y: p.y * height };
    score = Math.min(score, p.visibility);
  }
  if (landmarks[23] && landmarks[24])
    points.centerX = ((landmarks[23].x + landmarks[24].x) * width) / 2;
  const values = [
    measure(config.metric, points),
    ...config.checks.map((c) => measure(c.metric, points)),
  ];
  return values.every(Number.isFinite) ? { values, score } : null;
}

export function estimateView(landmarks, width, height) {
  if (
    ![11, 12, 23, 24].every(
      (i) => landmarks[i] && Number.isFinite(landmarks[i].x) && Number.isFinite(landmarks[i].y),
    )
  )
    return NaN;
  const p = (i) => ({ x: landmarks[i].x * width, y: landmarks[i].y * height });
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const torso = distance(mid(p(11), p(12)), mid(p(23), p(24)));
  return torso > 10 ? distance(p(11), p(12)) / torso : NaN;
}

// Para una flexión, el vértice del ángulo es la articulación principal.
export function markedJoints(metric, sides) {
  const names = metric.type === "angle" ? [metric.joints[1]] : metric.joints;
  return [...new Set(sides.flatMap((side) => names.map((name) => LANDMARKS[side][name])))];
}
