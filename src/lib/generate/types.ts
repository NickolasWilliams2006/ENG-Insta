import type { AnyPayload, PostType } from "@/lib/posts/schema";

export interface SourceSection {
  id: string;
  ordinal: number;
  locator: string;
  heading: string;
  text: string;
}

/** A generated (not yet stored) post, always tied to a source section. */
export interface GeneratedItem {
  type: PostType;
  title: string;
  topicName: string;
  difficulty: number;
  caption: string;
  payload: AnyPayload;
  sectionId: string | null;
  locator: string | null;
  excerpt: string | null;
  verified: boolean;
  uncertainty: string | null;
  tags: string[];
}

export interface GenerationOptions {
  documentTitle: string;
  courseName: string;
  existingTopics: string[];
  maxItems?: number;
  focus?: string; // optional topic focus / user instruction
  onProgress?: (fraction: number, message: string) => void;
}

export interface GenerationOutput {
  items: GeneratedItem[];
  stats: Record<string, unknown>;
}
