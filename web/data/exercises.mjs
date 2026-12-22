// Reglas iniciales para una cámara. Los ángulos son umbrales de prototipo.
const angle = (a, b, c) => ({ type: "angle", joints: [a, b, c] });
const upright = { type: "vertical", joints: ["shoulder", "hip"] };
const rule = (metric, min, max, message) => ({ metric, min, max, message });
const item = (
  name,
  view,
  metric,
  start,
  end,
  checks,
  diagram,
  steps,
  equipment = "Sin material",
) => ({ name, view, metric, start, end, checks, diagram, steps, equipment });
const knee = angle("hip", "knee", "ankle");
const hip = angle("shoulder", "hip", "knee");
const elbow = angle("shoulder", "elbow", "wrist");
const arm = angle("hip", "shoulder", "elbow");
const straightArm = rule(elbow, 145, 180);
const body = rule(
  angle("shoulder", "hip", "ankle"),
  155,
  180,
  "Alinea hombros, cadera y tobillos.",
);
const horizontal = rule(upright, 0, 0.75);
const standing = rule(upright, 0.78, 1);
const curlArm = rule(arm, 0, 38, "Mantén el brazo superior cerca del costado.");
export const exercises = {
  squat: item(
    "Sentadilla",
    "side",
    knee,
    [155, 180],
    [75, 110],
    [
      rule(hip, 40, 180, "Controla la posición de la cadera."),
      {
        metric: { type: "footTilt", joints: ["heel", "toe"] },
        maxDelta: 12,
        message: "Mantén el talón apoyado.",
      },
    ],
    "squat",
    [
      "De pie, pies a una distancia cómoda y talones apoyados.",
      "Flexiona caderas y rodillas hasta una profundidad cómoda. Mantén las rodillas orientadas con los pies.",
      "Empuja el suelo y vuelve a levantarte con control.",
    ],
  ),
  split: item(
    "Sentadilla dividida",
    "side",
    knee,
    [145, 180],
    [70, 105],
    [rule(hip, 55, 180)],
    "split",
    [
      "Coloca un pie delante y otro detrás, con espacio lateral para el equilibrio.",
      "Baja flexionando ambas rodillas sin mover los pies.",
      "Sube con control. Completa las repeticiones de una pierna y luego cambia.",
    ],
  ),
  hinge: item(
    "Bisagra de cadera",
    "side",
    hip,
    [155, 180],
    [75, 110],
    [rule(knee, 125, 180)],
    "hinge",
    [
      "De pie, flexiona ligeramente las rodillas.",
      "Lleva la cadera atrás con el tronco inclinado y la espalda cómoda.",
      "Extiende la cadera para volver a estar de pie.",
    ],
    "Sin material o mancuernas",
  ),
  bridge: item(
    "Puente de glúteos",
    "side",
    hip,
    [75, 120],
    [155, 180],
    [horizontal, rule(knee, 55, 130)],
    "bridge",
    [
      "Túmbate boca arriba con rodillas flexionadas y pies apoyados.",
      "Eleva la pelvis hasta alinear hombros, cadera y rodillas.",
      "Desciende con control sin forzar la zona lumbar.",
    ],
  ),
  legcurl: item(
    "Flexión de rodilla de pie",
    "side",
    knee,
    [155, 180],
    [65, 100],
    [rule(hip, 150, 180)],
    "legcurl",
    [
      "De pie, sujétate a un apoyo estable si hace falta.",
      "Lleva un talón hacia el glúteo sin adelantar la cadera.",
      "Baja despacio. Trabaja una pierna cada vez.",
    ],
  ),
  calf: item(
    "Elevación de talones",
    "side",
    angle("knee", "ankle", "toe"),
    [75, 105],
    [120, 160],
    [standing, rule(knee, 150, 180)],
    "calf",
    [
      "De pie, apoya los pies y sujétate a un soporte estable.",
      "Eleva los talones manteniendo el apoyo sobre los dedos.",
      "Baja lentamente hasta apoyar los talones.",
    ],
  ),
  seatedcalf: item(
    "Elevación de talones sentado",
    "side",
    angle("knee", "ankle", "toe"),
    [75, 105],
    [120, 160],
    [rule(knee, 65, 120)],
    "seatedcalf",
    [
      "Siéntate en una silla estable con los pies apoyados y las rodillas flexionadas.",
      "Eleva los talones sin despegar los dedos.",
      "Baja con control. Usa una carga ligera sobre los muslos si procede.",
    ],
    "Silla estable",
  ),
  pushup: item(
    "Flexión en suelo",
    "side",
    elbow,
    [155, 180],
    [65, 100],
    [body, horizontal],
    "pushup",
    [
      "Apoya manos y pies, con el cuerpo alineado.",
      "Flexiona los codos y acerca el pecho al suelo sin dejar caer la cadera.",
      "Empuja hasta extender los brazos. Usa una variante más fácil si lo necesitas.",
    ],
  ),
  wallpush: item(
    "Flexión en pared",
    "side",
    elbow,
    [155, 180],
    [65, 105],
    [body, standing],
    "wallpush",
    [
      "Apoya las manos en una pared y aleja los pies a una distancia cómoda.",
      "Acerca el pecho a la pared flexionando los codos.",
      "Empuja para volver manteniendo el cuerpo alineado.",
    ],
    "Pared",
  ),
  floorpress: item(
    "Press de suelo",
    "side",
    elbow,
    [155, 180],
    [70, 105],
    [horizontal, rule(arm, 30, 115)],
    "floorpress",
    [
      "Túmbate boca arriba con una carga ligera en cada mano.",
      "Baja los brazos con control hasta que los brazos superiores toquen el suelo.",
      "Empuja hacia arriba sin golpear los codos.",
    ],
    "Mancuernas",
  ),
  row: item(
    "Remo inclinado",
    "side",
    elbow,
    [155, 180],
    [65, 100],
    [rule(upright, 0, 0.8), rule(arm, 0, 85)],
    "row",
    [
      "Inclina el tronco desde la cadera y mantén una posición estable.",
      "Lleva el codo hacia atrás acercando la carga al costado.",
      "Extiende el brazo con control sin balancear el tronco.",
    ],
    "Mancuerna o banda",
  ),
  pullover: item(
    "Pullover en suelo",
    "side",
    angle("hip", "shoulder", "wrist"),
    [75, 105],
    [140, 165],
    [horizontal, straightArm],
    "pullover",
    [
      "Túmbate boca arriba y sujeta una carga ligera sobre el pecho.",
      "Lleva los brazos hacia atrás hasta un rango cómodo, con codos ligeramente flexionados.",
      "Vuelve sobre el pecho sin arquear la espalda.",
    ],
    "Mancuerna ligera",
  ),
  curl: item(
    "Curl de bíceps",
    "side",
    elbow,
    [150, 180],
    [55, 85],
    [standing, curlArm],
    "curl",
    [
      "De pie, brazos al costado y palmas hacia delante.",
      "Flexiona los codos sin adelantar los brazos ni balancear el tronco.",
      "Baja lentamente.",
    ],
    "Mancuernas o banda",
  ),
  hammer: item(
    "Curl martillo",
    "side",
    elbow,
    [150, 180],
    [55, 85],
    [standing, curlArm],
    "curl",
    [
      "Sujeta las cargas con las palmas enfrentadas.",
      "Flexiona los codos manteniendo los brazos cerca del cuerpo.",
      "Baja con control y conserva el agarre neutro.",
    ],
    "Mancuernas",
  ),
  overhead: item(
    "Extensión de tríceps sobre la cabeza",
    "side",
    elbow,
    [155, 180],
    [65, 100],
    [rule(arm, 135, 180)],
    "overhead",
    [
      "Eleva los brazos con una carga ligera y cómoda.",
      "Flexiona los codos dejando bajar la carga detrás de la cabeza.",
      "Extiende los codos sin forzar la espalda.",
    ],
    "Mancuerna o banda",
  ),
  kickback: item(
    "Patada de tríceps",
    "side",
    elbow,
    [65, 100],
    [155, 180],
    [rule(upright, 0, 0.8), rule(arm, 0, 45)],
    "kickback",
    [
      "Inclina el tronco y coloca el brazo superior cerca del costado.",
      "Extiende el codo llevando la mano hacia atrás.",
      "Flexiona de nuevo sin mover el brazo superior.",
    ],
    "Mancuerna",
  ),
  lateral: item(
    "Elevación lateral",
    "front",
    arm,
    [0, 25],
    [70, 100],
    [straightArm, standing],
    "lateral",
    [
      "De frente, empieza con los brazos junto al cuerpo.",
      "Eleva los brazos hacia los lados hasta una altura cómoda cercana a los hombros.",
      "Baja sin balancearte ni encoger los hombros.",
    ],
    "Sin material o mancuernas ligeras",
  ),
  press: item(
    "Press de hombros",
    "front",
    arm,
    [55, 95],
    [145, 175],
    [standing, rule(elbow, 65, 180)],
    "press",
    [
      "Empieza con las manos cerca de los hombros.",
      "Empuja hacia arriba hasta una extensión cómoda.",
      "Baja con control sin arquear el tronco.",
    ],
    "Mancuernas o banda",
  ),
  raise: item(
    "Elevación frontal",
    "side",
    angle("hip", "shoulder", "wrist"),
    [0, 30],
    [75, 100],
    [standing, straightArm],
    "raise",
    [
      "De pie, deja los brazos a los lados.",
      "Eleva los brazos al frente hasta cerca de los hombros.",
      "Desciende lentamente sin balancearte.",
    ],
    "Sin material o mancuernas ligeras",
  ),
  crunch: item(
    "Abdominal corto",
    "side",
    hip,
    [120, 165],
    [75, 105],
    [rule(upright, 0, 0.8), rule(knee, 55, 130)],
    "crunch",
    [
      "Túmbate boca arriba con rodillas flexionadas y manos sobre el pecho.",
      "Eleva suavemente los hombros acercando las costillas a la pelvis.",
      "Desciende sin tirar del cuello.",
    ],
  ),
  kneeup: item(
    "Elevación de rodilla de pie",
    "side",
    hip,
    [150, 180],
    [75, 105],
    [standing],
    "kneeup",
    [
      "De pie, busca un apoyo estable si lo necesitas.",
      "Eleva una rodilla hacia el torso manteniendo el tronco erguido.",
      "Baja con control y completa la serie de ese lado.",
    ],
  ),
};
// Vista frontal opcional. La altura proyectada aproxima la profundidad con la cámara a la altura de la cadera.
exercises.squatFront = item(
  "Sentadilla frontal",
  "front",
  { type: "height", joints: ["hip", "knee", "shoulder"], unit: "% del tronco" },
  [55, 200],
  [-40, 15],
  [
    {
      metric: { type: "medial", joints: ["hip", "knee", "ankle", "shoulder"] },
      max: 0.22,
      maxDelta: 0.12,
      message: "Alinea las rodillas con los pies.",
    },
  ],
  "squatFront",
  [
    "Colócate de frente con los pies en una posición cómoda.",
    "Baja controladamente manteniendo las rodillas orientadas con los pies.",
    "Vuelve a subir sin desplazar las rodillas hacia dentro.",
  ],
);
exercises.squatFront.smoothingMs = 45;
exercises.squatFront.earlyRangeWarning = true;

// Las referencias se toman al inicio de cada serie. Los límites son provisionales.
const stable = (metric, maxAbsDelta, message) => ({ metric, maxAbsDelta, message });
const verticalAngle = { type: "verticalAngle", joints: ["shoulder", "hip"] };
const stability = {
  hinge: [stable(knee, 22, "Mantén una ligera flexión de rodillas.")],
  bridge: [stable(knee, 25, "Mantén los pies estables.")],
  legcurl: [stable(hip, 18, "Mantén la cadera estable.")],
  calf: [stable(knee, 15, "Mantén las rodillas estables.")],
  seatedcalf: [stable(knee, 18, "Mantén las rodillas estables.")],
  row: [stable(verticalAngle, 15, "Mantén el tronco estable.")],
  pullover: [stable(elbow, 20, "Mantén los codos ligeramente flexionados.")],
  curl: [
    stable(arm, 15, "Evita adelantar el brazo."),
    stable(verticalAngle, 12, "Evita balancear el tronco."),
  ],
  hammer: [
    stable(arm, 15, "Evita adelantar el brazo."),
    stable(verticalAngle, 12, "Evita balancear el tronco."),
  ],
  overhead: [
    stable(arm, 18, "Mantén los brazos sobre la cabeza."),
    stable(verticalAngle, 15, "Evita inclinar el tronco."),
  ],
  kickback: [
    stable(arm, 15, "Mantén el brazo superior fijo."),
    stable(verticalAngle, 15, "Mantén el tronco estable."),
  ],
  lateral: [stable(verticalAngle, 12, "Evita balancear el tronco.")],
  press: [stable(verticalAngle, 12, "Evita inclinar el tronco.")],
  raise: [stable(verticalAngle, 12, "Evita balancear el tronco.")],
  crunch: [stable(knee, 18, "Mantén las piernas estables.")],
  kneeup: [stable(verticalAngle, 15, "Mantén el tronco erguido.")],
};
for (const [id, checks] of Object.entries(stability)) exercises[id].checks.push(...checks);

export const unilateral = new Set(["split", "legcurl", "kneeup"]);
exercises.squat.smoothingMs = 45;
exercises.squat.earlyRangeWarning = true;
exercises.squat.maxViewRatio = 0.6;
exercises.squatFront.minViewRatio = 0.75;

// Solo se calibran métricas expresadas en grados.
export const canCalibrate = (base) => base?.metric?.type === "angle";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export function personalRanges(base, repetitions) {
  if (!canCalibrate(base) || repetitions.length !== 3) return null;
  const median = (values) => [...values].sort((a, b) => a - b)[1];
  const start = median(repetitions.map((r) => r.start));
  const end = median(repetitions.map((r) => r.end));
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  const range = (center, original) => [
    clamp(center - 8, Math.max(0, original[0] - 25), Math.min(180, original[0] + 25)),
    clamp(center + 8, Math.max(0, original[1] - 25), Math.min(180, original[1] + 25)),
  ];
  const ranges = { start: range(start, base.start), end: range(end, base.end) };
  return validPersonalRanges(base, ranges) ? ranges : null;
}

export function validPersonalRanges(base, ranges) {
  if (!canCalibrate(base) || !ranges) return false;
  const valid = (range, original) =>
    Array.isArray(range) &&
    range.length === 2 &&
    range.every(
      (v, i) => Number.isFinite(v) && v >= 0 && v <= 180 && Math.abs(v - original[i]) <= 25,
    ) &&
    range[0] <= range[1];
  if (!valid(ranges.start, base.start) || !valid(ranges.end, base.end)) return false;
  const descending = base.start[0] + base.start[1] > base.end[0] + base.end[1];
  return descending ? ranges.start[0] > ranges.end[1] : ranges.start[1] < ranges.end[0];
}
