const entry = (id, reps = 10, sets = 2) => ({ id, reps, sets, rest: 60 });
export const routines = {
  chest: { name: "Pectorales", items: [entry("pushup", 8), entry("floorpress")] },
  back: { name: "Espalda", items: [entry("row"), entry("pullover", 8)] },
  shoulders: { name: "Hombros", items: [entry("lateral"), entry("press", 8), entry("raise")] },
  biceps: { name: "Bíceps", items: [entry("curl"), entry("hammer")] },
  triceps: { name: "Tríceps", items: [entry("overhead", 8), entry("kickback")] },
  quads: { name: "Cuádriceps", items: [entry("squat"), entry("split", 8)] },
  glutes: { name: "Glúteos", items: [entry("bridge"), entry("hinge"), entry("split", 8)] },
  hamstrings: {
    name: "Isquiotibiales",
    items: [entry("hinge"), entry("legcurl", 8), entry("bridge")],
  },
  calves: { name: "Pantorrillas", items: [entry("calf", 12), entry("seatedcalf", 12)] },
  core: { name: "Abdomen", items: [entry("crunch"), entry("kneeup", 8)] },
};
