// Indicaciones breves para leer durante el movimiento.
// Cada secuencia corresponde a inicio, recorrido y regreso.
export const cues = {
  squat: ["Ponte de pie", "Baja con control", "Sube con control"],
  squatFront: ["Ponte de pie", "Baja con control", "Sube con control"],
  split: ["Prepara la zancada", "Baja con control", "Sube con control"],
  hinge: ["De pie, estable", "Lleva la cadera atrás", "Extiende la cadera"],
  bridge: ["Apoya los pies", "Eleva la pelvis", "Baja con control"],
  legcurl: ["Mantén la cadera estable", "Flexiona la rodilla", "Baja el talón"],
  calf: ["Apoya los talones", "Eleva los talones", "Baja los talones"],
  seatedcalf: ["Apoya los talones", "Eleva los talones", "Baja los talones"],
  pushup: ["Alinea el cuerpo", "Baja con control", "Empuja hacia arriba"],
  wallpush: ["Alinea el cuerpo", "Acércate a la pared", "Empuja hacia atrás"],
  floorpress: ["Manos sobre el pecho", "Baja con control", "Empuja hacia arriba"],
  row: ["Mantén el tronco estable", "Lleva el codo atrás", "Extiende el brazo"],
  pullover: ["Manos sobre el pecho", "Lleva los brazos atrás", "Vuelve sobre el pecho"],
  curl: ["Brazos al costado", "Flexiona los codos", "Baja las manos"],
  overhead: ["Brazos arriba", "Flexiona los codos", "Extiende los codos"],
  kickback: ["Fija el brazo superior", "Extiende el codo", "Flexiona el codo"],
  lateral: ["Brazos al costado", "Eleva hacia los lados", "Baja los brazos"],
  press: ["Manos a los hombros", "Empuja hacia arriba", "Baja con control"],
  raise: ["Brazos al costado", "Eleva al frente", "Baja los brazos"],
  crunch: ["Apoya la espalda", "Eleva los hombros", "Baja con control"],
  kneeup: ["Mantén el tronco recto", "Eleva la rodilla", "Baja con control"],
};

export function movementCue(diagram, phase) {
  const sequence = cues[diagram];
  if (!sequence) return "Sigue el movimiento";
  return sequence[phase === "start" ? 0 : phase === "return" ? 2 : 1];
}
