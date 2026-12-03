import type { DocKind, PayloadFor, PostType } from "@/lib/posts/schema";

/**
 * Shape of the curated sample library that ships with the app so it is usable
 * before any real course material is uploaded.
 *
 * Rules for authors of seed content:
 *  - Content must be factually correct (it is educational material).
 *  - Each `source.excerpt` MUST appear verbatim inside the referenced document
 *    section's `text` (the seed script verifies this and fails otherwise).
 *  - `topic` must be the `key` of one of the course's topics.
 *  - `author` is optional: a sample student username (see seed/users.ts) for
 *    community posts; omitted = the official "synapse" account.
 */

export interface SeedSection {
  locator: string; // e.g. "Slide 4", "p. 2", "§ 3.1"
  heading: string;
  text: string;
}

export interface SeedDocument {
  key: string;
  title: string;
  filename: string; // e.g. "Lecture 7 - Electromagnetic Induction.pptx"
  kind: DocKind;
  instructorProvided?: boolean;
  sections: SeedSection[];
}

export type SeedPost = {
  [T in PostType]: {
    type: T;
    title: string;
    topic: string;
    difficulty: 1 | 2 | 3 | 4 | 5;
    caption?: string;
    tags?: string[];
    payload: PayloadFor<T>;
    source?: { doc: string; locator: string; excerpt: string };
    author?: string;
  };
}[PostType];

export interface SeedTopic {
  key: string;
  name: string;
  description: string;
}

export interface SeedCourse {
  key: string;
  name: string;
  code: string;
  subject: string; // physics | math | cs | aerospace | ...
  color: string; // hex, used for gradients
  emoji: string;
  description: string;
  topics: SeedTopic[];
  documents: SeedDocument[];
  posts: SeedPost[];
}
