// Short definitions behind the ? icons. The About page's glossary will hold the long versions.
export const DEFINITIONS = {
  accuracy: {
    term: "Picked the winner",
    question: "What does picked the winner mean?",
    short: "How often the team we gave the better chance actually won.",
  },
  logLoss: {
    term: "Log loss",
    question: "What is log loss?",
    short:
      "How surprised the forecasts were by the results, on average. Lower is better. Calling every game 50–50 scores 0.693, and confident misses cost the most.",
  },
  brier: {
    term: "Brier score",
    question: "What is the Brier score?",
    short:
      "The average squared gap between the forecast and what happened (1 for a win, 0 for a loss). Lower is better. Calling every game 50–50 scores 0.250.",
  },
  season: {
    term: "Log loss over the season",
    question: "What does the log loss chart show?",
    short:
      "The running log loss after each day of games. Below the coin-flip line means the forecasts are beating calling every game 50–50.",
  },
  calibration: {
    term: "Calibration",
    question: "What is calibration?",
    short:
      "Whether the forecasts mean what they say: of games where we gave the favorite about 60%, the favorite should win about 60% of the time.",
  },
} as const;

export type DefinitionKey = keyof typeof DEFINITIONS;
