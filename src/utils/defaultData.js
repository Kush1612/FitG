export const weeklyTemplates = {
  ppl: {
    label: "Push/Pull/Legs",
    goals: [
      "Protein target hit (1.6-2.2 g/kg)",
      "8 hours sleep",
      "10 min shoulder + hip mobility",
      "Post-workout stretching 8 min",
    ],
    workouts: [
      "Push: chest + shoulders + triceps",
      "Pull: back + biceps",
      "Legs: quads + hamstrings + calves",
      "Zone 2 cardio 30-40 min",
      "Core + recovery walk 20 min",
    ],
  },
  fatloss: {
    label: "Fat-loss",
    goals: [
      "Calorie deficit within target",
      "10k steps",
      "Protein in every meal",
      "No sugary drinks",
    ],
    workouts: [
      "HIIT intervals 18-22 min",
      "Full-body strength 35 min",
      "Incline walk 40 min",
      "Core circuit 15 min",
    ],
  },
  beginner: {
    label: "Beginner",
    goals: [
      "2-2.5L water",
      "Warm-up before every session",
      "Stretching 10 min",
      "7+ hours sleep",
    ],
    workouts: [
      "Bodyweight full-body 20 min",
      "Light dumbbells fundamentals 25 min",
      "Brisk walk 30 min",
      "Mobility + posture 15 min",
    ],
  },
};

export const defaultState = {
  goals: [
    { id: "g1", title: "Read 20 pages", completed: false },
    { id: "g2", title: "Drink 2L water", completed: false },
  ],
  workouts: [
    { id: "w1", title: "30 min strength", completed: false, note: "", photoUri: "" },
    { id: "w2", title: "15 min stretching", completed: false, note: "", photoUri: "" },
  ],
  history: [],
  dailySnapshots: [],
  lastUpdated: new Date().toISOString(),
};
