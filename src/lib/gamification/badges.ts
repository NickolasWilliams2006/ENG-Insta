export interface BadgeDef {
  key: string;
  name: string;
  emoji: string;
  description: string;
}

/** Badges reward learning behaviors (recall, retention, consistency) — not time spent. */
export const BADGES: BadgeDef[] = [
  { key: "first_answer", name: "First Recall", emoji: "🌱", description: "Answered your first question." },
  { key: "streak_3", name: "On a Roll", emoji: "🔥", description: "Hit your daily goal 3 days in a row." },
  { key: "streak_7", name: "Week Warrior", emoji: "🗓️", description: "Hit your daily goal 7 days in a row." },
  { key: "streak_30", name: "Habit Formed", emoji: "🏆", description: "Hit your daily goal 30 days in a row." },
  { key: "combo_10", name: "Sharp Mind", emoji: "⚡", description: "10 correct answers in a row." },
  { key: "comeback", name: "Comeback", emoji: "🔁", description: "Got a question right days after missing it." },
  { key: "long_recall", name: "Elephant Memory", emoji: "🐘", description: "Correctly recalled something you last reviewed 14+ days ago." },
  { key: "first_retained", name: "It Stuck", emoji: "🧠", description: "First topic reached Retained." },
  { key: "first_mastered", name: "Master", emoji: "👑", description: "First topic reached Mastered." },
  { key: "calibrated", name: "Well Calibrated", emoji: "🎯", description: "20 'I knew this' answers with ≥ 90% accuracy." },
  { key: "first_upload", name: "Librarian", emoji: "📚", description: "Uploaded your first course material." },
  { key: "creator", name: "Creator", emoji: "✍️", description: "Published a post to your followers or the public." },
  { key: "helper", name: "Helping Hand", emoji: "🤝", description: "Left your first comment." },
  { key: "challenger", name: "Challenger", emoji: "⚔️", description: "Challenged a friend with a question." },
  { key: "exam_ready", name: "Exam Ready", emoji: "📝", description: "Scored 80%+ on a practice exam." },
  { key: "reviewer_100", name: "Centurion", emoji: "💯", description: "Completed 100 spaced-repetition reviews." },
];

export const BADGE_MAP = new Map(BADGES.map((b) => [b.key, b]));
