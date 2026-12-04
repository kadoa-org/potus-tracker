// Reader-facing names of the policy areas scripts/executive-order-topics.mjs classifies orders into, in the order
// filters list them. The keys are the classifier's; its criteria (what each area covers) live in that script.
export const TOPIC_LABELS = {
  trade: "Trade and tariffs",
  immigration: "Immigration",
  energy_environment: "Energy and environment",
  economy: "Economy and jobs",
  science_technology: "Science and technology",
  health: "Health",
  education_society: "Education and society",
  civil_rights: "Civil rights",
  justice: "Crime and justice",
  national_security: "National security",
  foreign_affairs: "Foreign affairs and sanctions",
  government: "Running the government",
  routine: "Routine administration",
};

export const topicLabel = (key) => {
  const label = TOPIC_LABELS[key];
  if (!label) throw new Error(`unknown executive order topic "${key}"`);
  return label;
};
