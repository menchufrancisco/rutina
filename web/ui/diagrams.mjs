// Esquemas originales. Los ángulos aquí describen segmentos en la página.
const side = {
  squat: [
    [-90, 90, 90, 75, 75],
    [-62, 38, 108, 45, 35],
  ],
  split: [
    [-90, 70, 105, 90, 90],
    [-85, 30, 105, 90, 90],
  ],
  hinge: [
    [-90, 90, 90, 90, 90],
    [-35, 83, 95, 90, 90],
  ],
  bridge: [
    [155, 48, 130, 170, 170],
    [180, 25, 125, 180, 180],
  ],
  legcurl: [
    [-90, 90, 90, 90, 90],
    [-90, 90, 0, 90, 90],
  ],
  calf: [
    [-90, 90, 90, 90, 90],
    [-90, 90, 90, 90, 90],
  ],
  seatedcalf: [
    [-90, 0, 90, 90, 90],
    [-90, 0, 90, 90, 90],
  ],
  pushup: [
    [0, 180, 180, 90, 90],
    [0, 180, 180, 140, 40],
  ],
  wallpush: [
    [-55, 125, 125, 0, 0],
    [-40, 140, 140, 120, 0],
  ],
  floorpress: [
    [180, 0, 0, -90, -90],
    [180, 0, 0, 170, -90],
  ],
  row: [
    [-35, 85, 95, 90, 90],
    [-35, 85, 95, 150, -125],
  ],
  pullover: [
    [180, 0, 0, -90, -90],
    [180, 0, 0, -155, -155],
  ],
  curl: [
    [-90, 90, 90, 90, 90],
    [-90, 90, 90, 90, -35],
  ],
  overhead: [
    [-90, 90, 90, -85, -85],
    [-90, 90, 90, -85, 20],
  ],
  kickback: [
    [-35, 85, 95, 150, 65],
    [-35, 85, 95, 150, 150],
  ],
  raise: [
    [-90, 90, 90, 90, 90],
    [-90, 90, 90, 0, 0],
  ],
  crunch: [
    [180, 45, 130, 155, 155],
    [-145, 45, 130, -145, -145],
  ],
  kneeup: [
    [-90, 90, 90, 90, 90],
    [-90, 5, 85, 90, 90],
  ],
};
// trunk, thigh, shin, upper arm, forearm; longitud relativa común
const rad = (d) => (d * Math.PI) / 180;
const add = (p, d, l) => [p[0] + Math.cos(rad(d)) * l, p[1] + Math.sin(rad(d)) * l];
function sidePose(a, key, phase) {
  const [tr, th, sh, ua, fa] = a;
  const hip = [0, 0],
    shoulder = add(hip, tr, 45),
    head = add(shoulder, tr, 17);
  const knee = add(hip, th, 38),
    ankle = add(knee, sh, 36);
  let toe = add(ankle, 0, 17);
  if ((key === "calf" || key === "seatedcalf") && phase) toe = add(ankle, 32, 17);
  const elbow = add(shoulder, ua, 28),
    wrist = add(elbow, fa, 26);
  const segments = [
    [shoulder, hip],
    [hip, knee],
    [knee, ankle],
    [ankle, toe],
    [shoulder, elbow],
    [elbow, wrist],
  ];
  const extra = [];
  if (key === "split") {
    const k = add(hip, phase ? 125 : 120, 34),
      an = add(k, phase ? 55 : 105, 32);
    extra.push([hip, k], [k, an], [an, add(an, 0, 14)]);
  }
  if (key === "legcurl" || key === "kneeup") {
    const k = add(hip, 90, 38),
      an = add(k, 90, 36);
    extra.push([hip, k], [k, an], [an, add(an, 0, 15)]);
  }
  return { head, segments, extra };
}
function frontPose(key, phase) {
  if (key === "squatFront") {
    const s = [-16, phase ? 30 : 0],
      h = [-11, phase ? 72 : 44];
    const k = phase ? [-29, 91] : [-14, 80],
      a = [-20, 115];
    const m = (p) => [-p[0], p[1]];
    const e = [s[0] - 5, s[1] + 23],
      w = [s[0] - 5, s[1] + 46];
    return {
      head: [0, s[1] - 17],
      extra: [],
      segments: [
        [s, m(s)],
        [h, m(h)],
        [s, h],
        [m(s), m(h)],
        [h, k],
        [k, a],
        [a, [-25, 120]],
        [m(h), m(k)],
        [m(k), m(a)],
        [m(a), [25, 120]],
        [s, e],
        [e, w],
        [m(s), m(e)],
        [m(e), m(w)],
      ],
    };
  }
  const shoulder = [0, 0],
    hip = [0, 44],
    head = [0, -17];
  const segments = [],
    extra = [];
  const mirror = (p) => [-p[0], p[1]];
  const s = [-16, 0],
    h = [-11, 44],
    k = [-12, 80],
    a = [-13, 115];
  segments.push(
    [s, mirror(s)],
    [h, mirror(h)],
    [s, h],
    [h, k],
    [k, a],
    [a, [-18, 120]],
    [mirror(s), mirror(h)],
    [mirror(h), mirror(k)],
    [mirror(k), mirror(a)],
    [mirror(a), [18, 120]],
  );
  let e, w;
  if (key === "lateral") {
    e = add(s, phase ? 175 : 95, 27);
    w = add(e, phase ? 175 : 95, 25);
  } else {
    e = add(s, phase ? -110 : 160, 27);
    w = add(e, phase ? -100 : -90, 25);
  }
  segments.push([s, e], [e, w], [mirror(s), mirror(e)], [mirror(e), mirror(w)]);
  return { head, segments, extra };
}
function renderPose(pose, x) {
  const all = [pose.head, ...pose.segments.flat(), ...pose.extra.flat()];
  const minX = Math.min(...all.map((p) => p[0])) - 9,
    maxX = Math.max(...all.map((p) => p[0])) + 9;
  const minY = Math.min(...all.map((p) => p[1])) - 9,
    maxY = Math.max(...all.map((p) => p[1])) + 9;
  const scale = Math.min(150 / (maxX - minX), 140 / (maxY - minY));
  const tx = x + 85 - ((minX + maxX) * scale) / 2,
    ty = 81 - ((minY + maxY) * scale) / 2;
  const point = (p) => [tx + p[0] * scale, ty + p[1] * scale];
  const line = ([a, b], color, width) => {
    const [ax, ay] = point(a),
      [bx, by] = point(b);
    return `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
  };
  const [hx, hy] = point(pose.head);
  return (
    pose.extra.map((s) => line(s, "#66828b", 3)).join("") +
    pose.segments.map((s) => line(s, "#66e3be", 4)).join("") +
    `<circle cx="${hx}" cy="${hy}" r="${Math.max(5, 8 * scale)}" fill="#dbe7eb"/>`
  );
}
export function diagram(key, view) {
  const poses = [0, 1].map((i) =>
    view === "front" ? frontPose(key, i) : sidePose(side[key][i], key, i),
  );
  return `<svg viewBox="0 0 360 186" role="img" aria-label="Esquema de posición inicial y final" xmlns="http://www.w3.org/2000/svg">
    <rect x="1" y="1" width="173" height="160" rx="12" fill="#0c1720"/>
    <rect x="186" y="1" width="173" height="160" rx="12" fill="#0c1720"/>
    ${renderPose(poses[0], 2)}${renderPose(poses[1], 187)}
    <g fill="#a6b5c4" font-size="12" text-anchor="middle" font-family="system-ui,sans-serif">
    <text x="87" y="179">Inicio</text><text x="272" y="179">Punto final</text></g></svg>`;
}
