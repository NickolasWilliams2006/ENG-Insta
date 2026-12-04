/**
 * Decorative cover art for posts, reels and course pages.
 *
 * The images in public/media/covers are AI-generated illustrations with no text or diagrams,
 * so they can never contradict the material: every fact, equation and plot is still rendered
 * from the post's own data. A cover is chosen by matching the post's topic and course against
 * subject keywords; posts that match nothing keep the plain course-color gradient.
 */

export interface Cover {
  id: string;
  src: string;
}

interface Subject {
  id: string;
  files: string[];
  keywords: string[];
}

const SUBJECTS: Subject[] = [
  {
    id: "electromagnetism",
    files: ["em-field", "em-coil"],
    keywords: ["magnet", "flux", "faraday", "lenz", "induction", "inductance", "electromagnet", "em wave", "electric field", "electric charge", "coulomb", "gauss", "maxwell", "polariz", "physics"],
  },
  {
    id: "circuits",
    files: ["circuits-board", "circuits-parts"],
    keywords: ["electronic", "circuit", "capacitor", "resistor", "inductor", "diode", "transistor", "semiconductor", "phasor", "impedance", "ac power", "power factor", "transformer", "rectifier", "op amp", "voltage", "zener"],
  },
  {
    id: "signals",
    files: ["waves"],
    keywords: ["fourier", "signal", "frequency response", "bode", "spectrum", "oscillat", "sinusoid", "sampling", "filter", "instrumentation", "measurement", "harmonic", "aliasing", "wave"],
  },
  {
    id: "calculus",
    files: ["calculus"],
    keywords: ["calculus", "derivative", "integral", "limit", "chain rule", "product rule", "quotient rule", "continuity", "implicit differentiation", "related rates", "optimization"],
  },
  {
    id: "diffeq",
    files: ["diffeq"],
    keywords: ["differential equation", "ode", "pde", "laplace", "heat equation", "operational method", "dirichlet", "boundary value", "eigen", "second-order", "transfer function", "delta function"],
  },
  {
    id: "aerospace",
    files: ["aerospace"],
    keywords: ["aerospace", "aerodynamic", "flight", "lift", "drag", "airfoil", "wing", "mach", "compressib", "propulsion", "aircraft", "bernoulli", "boundary layer"],
  },
  {
    id: "structures",
    files: ["structures"],
    keywords: ["structur", "thin-walled", "thin walled", "beam", "stress", "strain", "torsion", "shear", "flexure", "bending", "buckling", "fuselage", "truss"],
  },
  {
    id: "computing",
    files: ["computing"],
    keywords: ["data structure", "algorithm", "hash", "recursion", "big-o", "big o", "graph", "binary tree", "sorting", "linked list", "stack", "queue", "programming", "computer science", "complexity"],
  },
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PATTERNS = SUBJECTS.map((s) => ({ s, res: s.keywords.map((k) => new RegExp(`\\b${escape(k)}`, "i")) }));

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Best-matching subject for some text, weighting the most specific text (the topic) highest. */
export function subjectFor(parts: { text: string; weight: number }[]): Subject | null {
  let best: Subject | null = null;
  let bestScore = 0;
  for (const { s, res } of PATTERNS) {
    let score = 0;
    for (const { text, weight } of parts) if (text) for (const re of res) if (re.test(text)) score += weight;
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return best;
}

const pick = (subject: Subject, key: string): Cover => ({ id: subject.id, src: `/media/covers/${subject.files[hash(key) % subject.files.length]}.webp` });

interface CourseLike {
  id: string;
  name: string;
  code?: string;
  subject?: string;
}

/** Cover for a post: its topic decides first, then its course. Variants are stable per post. */
export function coverForPost(post: { id: string; course: CourseLike; topic: { name: string } | null }): Cover | null {
  const subject = subjectFor([
    { text: post.topic?.name ?? "", weight: 3 },
    { text: `${post.course.name} ${post.course.code ?? ""}`, weight: 2 },
    { text: post.course.subject ?? "", weight: 1 },
  ]);
  return subject ? pick(subject, post.id) : null;
}

/** Cover for a course page, optionally using its topic names when the course name is generic ("MATH 4564"). */
export function coverForCourse(course: CourseLike, topicNames: string[] = []): Cover | null {
  const subject = subjectFor([
    { text: `${course.name} ${course.code ?? ""}`, weight: 3 },
    { text: topicNames.join(" · "), weight: 1 },
    { text: course.subject ?? "", weight: 1 },
  ]);
  return subject ? pick(subject, course.id) : null;
}

/**
 * CSS background: the cover under a course-colored scrim dark enough for white text.
 * `strength` is how much of the image shows through (0 = gradient only, 1 = image only).
 */
export function coverBackground(cover: Cover | null, color: string, fallback: string, strength = 0.55): string {
  if (!cover) return fallback;
  const top = Math.round((1 - strength) * 100);
  return [
    `linear-gradient(165deg, color-mix(in srgb, ${color} ${top}%, transparent) 0%, rgba(6,6,14,${(0.55 + (1 - strength) * 0.3).toFixed(2)}) 70%)`,
    `url(${cover.src}) center / cover no-repeat`,
    "#07070d",
  ].join(", ");
}
