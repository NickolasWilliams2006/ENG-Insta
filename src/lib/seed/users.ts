export interface SeedUser {
  username: string;
  displayName: string;
  bio: string;
  school: string;
  hue: number;
  courses: string[]; // course keys they're enrolled in
  weeklyXp: number; // approximate, for leaderboard realism
}

export const OFFICIAL = {
  username: "synapse",
  displayName: "Synapse Learn",
  bio: "Curated sample courses so you can start learning right away. Upload your own notes to make the feed yours.",
  hue: 268,
};

export const SAMPLE_STUDENTS: SeedUser[] = [
  { username: "maya.codes", displayName: "Maya Chen", bio: "CS + math double major · recursion enjoyer · 🧋", school: "State Tech", hue: 160, courses: ["cs", "calculus", "diffeq"], weeklyXp: 1240 },
  { username: "dev_patel", displayName: "Dev Patel", bio: "AOE '27 · future propulsion engineer ✈️", school: "State Tech", hue: 24, courses: ["aerospace", "physics", "calculus"], weeklyXp: 980 },
  { username: "sofia.studies", displayName: "Sofia Martinez", bio: "Physics TA · I make mnemonics so you don't have to 🧲", school: "State Tech", hue: 300, courses: ["physics", "calculus", "diffeq"], weeklyXp: 1510 },
  { username: "liam.k", displayName: "Liam Kowalski", bio: "Math tutor. Ask me about the chain rule.", school: "State Tech", hue: 210, courses: ["calculus", "diffeq"], weeklyXp: 720 },
  { username: "aisha.b", displayName: "Aisha Bello", bio: "Engineering science · coffee-powered", school: "State Tech", hue: 340, courses: ["physics", "aerospace"], weeklyXp: 860 },
  { username: "noah.lift", displayName: "Noah Kim", bio: "Glider pilot & aero nerd · L/D maxxing", school: "State Tech", hue: 190, courses: ["aerospace", "physics"], weeklyXp: 640 },
  { username: "emma.r", displayName: "Emma Rossi", bio: "DiffEq survivor, now helping others survive 🌊", school: "State Tech", hue: 45, courses: ["diffeq", "calculus"], weeklyXp: 1100 },
  { username: "theo.w", displayName: "Theo Walker", bio: "Sophomore · building a study streak 🔥", school: "State Tech", hue: 120, courses: ["cs", "physics"], weeklyXp: 530 },
];

export const DEMO_USER = {
  username: "demo",
  email: "demo@synapse.app",
  password: "synapse-demo",
  displayName: "Jordan Rivera",
  bio: "Engineering student · studying smarter, one scroll at a time",
  school: "State Tech",
  hue: 255,
};

export const SAMPLE_COMMENTS = [
  "This finally made it click 🙌",
  "Saving this for the midterm",
  "The sign convention gets me every time",
  "Can someone explain step 2?",
  "Great mnemonic!",
  "Our professor said this exact thing in lecture",
  "Got it wrong the first time, right the second 💪",
  "Wish my textbook explained it like this",
  "Adding to my review deck",
  "This is on the practice exam for sure",
];
