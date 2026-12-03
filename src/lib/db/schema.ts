import { sql } from "drizzle-orm";
import {
  sqliteTable,
  text,
  integer,
  real,
  primaryKey,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

/*
 * Synapse data model (SQLite via better-sqlite3 + Drizzle).
 * Timestamps are stored as integer milliseconds since epoch.
 * JSON columns are stored as text with { mode: "json" }.
 */

const id = () => text("id").primaryKey();
const createdAt = () =>
  integer("created_at")
    .notNull()
    .default(sql`(unixepoch() * 1000)`);

export interface UserSettings {
  dailyGoal: number; // answered items per day
  sessionMinutes: number; // focused-session length before a break suggestion
  breakMinutes: number;
  breakReminders: boolean;
  defaultVisibility: "private" | "followers" | "public";
  showReasons: boolean; // "why am I seeing this" labels in the feed
  narration: boolean; // speak reel captions with browser TTS
}

export const DEFAULT_SETTINGS: UserSettings = {
  dailyGoal: 20,
  sessionMinutes: 25,
  breakMinutes: 5,
  breakReminders: true,
  defaultVisibility: "private",
  showReasons: true,
  narration: false,
};

export const users = sqliteTable(
  "users",
  {
    id: id(),
    email: text("email").notNull(),
    username: text("username").notNull(),
    displayName: text("display_name").notNull(),
    passwordHash: text("password_hash").notNull(),
    bio: text("bio").notNull().default(""),
    school: text("school").notNull().default(""),
    avatarHue: integer("avatar_hue").notNull().default(260),
    isOfficial: integer("is_official", { mode: "boolean" }).notNull().default(false),
    isSample: integer("is_sample", { mode: "boolean" }).notNull().default(false),
    settings: text("settings", { mode: "json" }).$type<UserSettings>().notNull(),
    xpTotal: integer("xp_total").notNull().default(0),
    streakCurrent: integer("streak_current").notNull().default(0),
    streakBest: integer("streak_best").notNull().default(0),
    lastActiveDay: text("last_active_day"), // YYYY-MM-DD (user local day)
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("users_email_idx").on(t.email),
    uniqueIndex("users_username_idx").on(t.username),
  ],
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(), // sha256(token)
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const courses = sqliteTable(
  "courses",
  {
    id: id(),
    ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    code: text("code").notNull().default(""),
    subject: text("subject").notNull().default("general"),
    color: text("color").notNull().default("#7c3aed"),
    emoji: text("emoji").notNull().default("📘"),
    description: text("description").notNull().default(""),
    visibility: text("visibility").$type<"private" | "public">().notNull().default("private"),
    createdAt: createdAt(),
  },
  (t) => [index("courses_owner_idx").on(t.ownerId)],
);

export const enrollments = sqliteTable(
  "enrollments",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    courseId: text("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.courseId] })],
);

export const topics = sqliteTable(
  "topics",
  {
    id: id(),
    courseId: text("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index("topics_course_idx").on(t.courseId)],
);

export type DocumentStatus = "uploaded" | "extracting" | "extracted" | "failed";

export const documents = sqliteTable(
  "documents",
  {
    id: id(),
    ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    courseId: text("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    filename: text("filename").notNull(),
    mime: text("mime").notNull(),
    size: integer("size").notNull().default(0),
    storageKey: text("storage_key"), // null for seeded text-only documents
    kind: text("kind").notNull().default("notes"),
    instructorProvided: integer("instructor_provided", { mode: "boolean" }).notNull().default(false),
    status: text("status").$type<DocumentStatus>().notNull().default("uploaded"),
    error: text("error"),
    sectionCount: integer("section_count").notNull().default(0),
    charCount: integer("char_count").notNull().default(0),
    extractionNote: text("extraction_note"),
    visibility: text("visibility").$type<"private" | "group" | "public">().notNull().default("private"),
    createdAt: createdAt(),
  },
  (t) => [index("documents_owner_idx").on(t.ownerId), index("documents_course_idx").on(t.courseId)],
);

/** A locatable chunk of a document: a slide, page, or heading section. */
export const docSections = sqliteTable(
  "doc_sections",
  {
    id: id(),
    documentId: text("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
    ordinal: integer("ordinal").notNull(),
    locator: text("locator").notNull(), // "Slide 4", "p. 2", "§ Faraday's law"
    heading: text("heading").notNull().default(""),
    text: text("text").notNull(),
  },
  (t) => [index("doc_sections_doc_idx").on(t.documentId)],
);

export type JobStatus = "queued" | "running" | "review" | "completed" | "failed";

export const generationJobs = sqliteTable(
  "generation_jobs",
  {
    id: id(),
    ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    courseId: text("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
    documentId: text("document_id").references(() => documents.id, { onDelete: "set null" }),
    engine: text("engine").$type<"claude" | "offline">().notNull(),
    scope: text("scope").notNull().default("document"), // document | topic | regenerate
    status: text("status").$type<JobStatus>().notNull().default("queued"),
    progress: real("progress").notNull().default(0),
    message: text("message"),
    itemCount: integer("item_count").notNull().default(0),
    stats: text("stats", { mode: "json" }).$type<Record<string, unknown>>(),
    error: text("error"),
    createdAt: createdAt(),
    finishedAt: integer("finished_at"),
  },
  (t) => [index("jobs_owner_idx").on(t.ownerId)],
);

export type PostStatus = "draft" | "published" | "archived";

export const posts = sqliteTable(
  "posts",
  {
    id: id(),
    authorId: text("author_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    courseId: text("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
    topicId: text("topic_id").references(() => topics.id, { onDelete: "set null" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    caption: text("caption").notNull().default(""),
    payload: text("payload", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
    difficulty: integer("difficulty").notNull().default(3),
    itemRating: real("item_rating").notNull().default(1100), // Elo difficulty, adapts with attempts
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    status: text("status").$type<PostStatus>().notNull().default("draft"),
    visibility: text("visibility").$type<"private" | "followers" | "group" | "public">().notNull().default("private"),
    groupId: text("group_id"),
    origin: text("origin").$type<"sample" | "ai" | "offline" | "user" | "instructor">().notNull().default("user"),
    sourceDocumentId: text("source_document_id").references(() => documents.id, { onDelete: "set null" }),
    sourceSectionId: text("source_section_id"),
    sourceLocator: text("source_locator"),
    sourceExcerpt: text("source_excerpt"),
    sourceVerified: integer("source_verified", { mode: "boolean" }).notNull().default(false),
    uncertaintyNote: text("uncertainty_note"),
    generationJobId: text("generation_job_id"),
    likeCount: integer("like_count").notNull().default(0),
    commentCount: integer("comment_count").notNull().default(0),
    saveCount: integer("save_count").notNull().default(0),
    shareCount: integer("share_count").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: integer("updated_at"),
  },
  (t) => [
    index("posts_course_idx").on(t.courseId, t.status),
    index("posts_author_idx").on(t.authorId),
    index("posts_topic_idx").on(t.topicId),
    index("posts_job_idx").on(t.generationJobId),
  ],
);

export const interactions = sqliteTable(
  "interactions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(), // impression | dwell | skip | reveal | hint | open | share
    value: real("value").notNull().default(0), // dwell ms etc.
    feedSession: text("feed_session"),
    createdAt: createdAt(),
  },
  (t) => [
    index("interactions_user_post_idx").on(t.userId, t.postId),
    index("interactions_user_time_idx").on(t.userId, t.createdAt),
  ],
);

export type Confidence = "knew" | "somewhat" | "guessed" | "unknown";

export const attempts = sqliteTable(
  "attempts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: text("post_id").references(() => posts.id, { onDelete: "cascade" }),
    topicId: text("topic_id"),
    courseId: text("course_id"),
    correct: integer("correct", { mode: "boolean" }).notNull(),
    score: real("score").notNull().default(0), // 0..1 (partial credit)
    confidence: text("confidence").$type<Confidence>(),
    rating: integer("rating"), // FSRS grade applied (1..4)
    hintsUsed: integer("hints_used").notNull().default(0),
    response: text("response", { mode: "json" }).$type<unknown>(),
    timeMs: integer("time_ms"),
    context: text("context").notNull().default("feed"), // feed | review | exam | challenge
    createdAt: createdAt(),
  },
  (t) => [
    index("attempts_user_idx").on(t.userId, t.createdAt),
    index("attempts_user_topic_idx").on(t.userId, t.topicId),
  ],
);

/** FSRS memory state per (user, post). */
export const srsCards = sqliteTable(
  "srs_cards",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    topicId: text("topic_id"),
    courseId: text("course_id"),
    due: integer("due").notNull(),
    stability: real("stability").notNull(),
    difficulty: real("difficulty").notNull(),
    elapsedDays: real("elapsed_days").notNull().default(0),
    scheduledDays: real("scheduled_days").notNull().default(0),
    learningSteps: integer("learning_steps").notNull().default(0),
    reps: integer("reps").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    state: integer("state").notNull().default(0), // 0 New, 1 Learning, 2 Review, 3 Relearning
    lastReview: integer("last_review"),
    correctCount: integer("correct_count").notNull().default(0),
    incorrectCount: integer("incorrect_count").notNull().default(0),
    reviewDays: integer("review_days").notNull().default(0), // distinct days with a successful review
    lastConfidence: text("last_confidence").$type<Confidence>(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.postId] }),
    index("srs_due_idx").on(t.userId, t.due),
    index("srs_topic_idx").on(t.userId, t.topicId),
  ],
);

export const reviewLogs = sqliteTable(
  "review_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    state: integer("state").notNull(),
    stability: real("stability").notNull(),
    difficulty: real("difficulty").notNull(),
    elapsedDays: real("elapsed_days").notNull(),
    scheduledDays: real("scheduled_days").notNull(),
    retrievability: real("retrievability"), // predicted recall prob. at review time
    correct: integer("correct", { mode: "boolean" }).notNull(),
    confidence: text("confidence"),
    reviewedAt: integer("reviewed_at").notNull(),
  },
  (t) => [index("review_logs_user_idx").on(t.userId, t.reviewedAt)],
);

export type MasteryLevel = "new" | "seen" | "learning" | "understood" | "retained" | "mastered";

export const topicMastery = sqliteTable(
  "topic_mastery",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    topicId: text("topic_id").notNull().references(() => topics.id, { onDelete: "cascade" }),
    courseId: text("course_id").notNull(),
    seenCount: integer("seen_count").notNull().default(0),
    attemptCount: integer("attempt_count").notNull().default(0),
    correctCount: integer("correct_count").notNull().default(0),
    recentAccuracy: real("recent_accuracy").notNull().default(0), // EW moving average
    ability: real("ability").notNull().default(1000), // Elo ability
    overconfidentErrors: integer("overconfident_errors").notNull().default(0),
    retention: real("retention"), // mean retrievability of the topic's cards
    level: text("level").$type<MasteryLevel>().notNull().default("new"),
    lastSeenAt: integer("last_seen_at"),
    lastAttemptAt: integer("last_attempt_at"),
    updatedAt: integer("updated_at"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.topicId] })],
);

export const likes = sqliteTable(
  "likes",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.postId] })],
);

export const saves = sqliteTable(
  "saves",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.postId] })],
);

export const comments = sqliteTable(
  "comments",
  {
    id: id(),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    parentId: text("parent_id"),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("comments_post_idx").on(t.postId)],
);

export const follows = sqliteTable(
  "follows",
  {
    followerId: text("follower_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    followingId: text("following_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.followerId, t.followingId] }),
    index("follows_following_idx").on(t.followingId),
  ],
);

export const exams = sqliteTable(
  "exams",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    courseId: text("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    examDate: integer("exam_date").notNull(),
    topicIds: text("topic_ids", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    difficulty: text("difficulty").$type<"easier" | "balanced" | "harder">().notNull().default("balanced"),
    goals: text("goals").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index("exams_user_idx").on(t.userId)],
);

export interface PracticeItem {
  id: string;
  section: "multiple_choice" | "short_answer" | "calculation" | "conceptual";
  type: "mcq" | "truefalse" | "numeric" | "fillblank" | "short";
  topicId: string | null;
  points: number;
  payload: Record<string, unknown>;
  origin: "ai" | "offline" | "instructor" | "bank";
  postId?: string;
  sourceLocator?: string | null;
  sourceDocumentTitle?: string | null;
}

export interface PracticeResult {
  itemId: string;
  response: unknown;
  correct: boolean;
  score: number; // 0..1
  feedback?: string;
}

export const practiceExams = sqliteTable(
  "practice_exams",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    examId: text("exam_id").references(() => exams.id, { onDelete: "set null" }),
    courseId: text("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    engine: text("engine").notNull(),
    status: text("status").$type<"generating" | "ready" | "submitted" | "failed">().notNull().default("generating"),
    items: text("items", { mode: "json" }).$type<PracticeItem[]>().notNull().default(sql`'[]'`),
    timeLimitMin: integer("time_limit_min").notNull().default(30),
    startedAt: integer("started_at"),
    submittedAt: integer("submitted_at"),
    score: real("score"),
    results: text("results", { mode: "json" }).$type<PracticeResult[]>(),
    error: text("error"),
    createdAt: createdAt(),
  },
  (t) => [index("practice_user_idx").on(t.userId)],
);

export const notifications = sqliteTable(
  "notifications",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    actorId: text("actor_id"),
    kind: text("kind").notNull(), // like | comment | follow | challenge | challenge_result | review_due | exam | badge | generation | group
    postId: text("post_id"),
    data: text("data", { mode: "json" }).$type<Record<string, unknown>>(),
    read: integer("read", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)],
);

export const challenges = sqliteTable(
  "challenges",
  {
    id: id(),
    fromUserId: text("from_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    toUserId: text("to_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    message: text("message").notNull().default(""),
    status: text("status").$type<"pending" | "answered">().notNull().default("pending"),
    fromCorrect: integer("from_correct", { mode: "boolean" }),
    toCorrect: integer("to_correct", { mode: "boolean" }),
    createdAt: createdAt(),
    answeredAt: integer("answered_at"),
  },
  (t) => [index("challenges_to_idx").on(t.toUserId)],
);

export const studyGroups = sqliteTable("study_groups", {
  id: id(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  inviteCode: text("invite_code").notNull(),
  courseId: text("course_id"),
  emoji: text("emoji").notNull().default("📚"),
  createdAt: createdAt(),
});

export const groupMembers = sqliteTable(
  "group_members",
  {
    groupId: text("group_id").notNull().references(() => studyGroups.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    role: text("role").$type<"owner" | "member">().notNull().default("member"),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.groupId, t.userId] }), index("group_members_user_idx").on(t.userId)],
);

/** Shared flashcard collections. */
export const decks = sqliteTable("decks", {
  id: id(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  courseId: text("course_id"),
  groupId: text("group_id"),
  visibility: text("visibility").$type<"private" | "group" | "public">().notNull().default("private"),
  createdAt: createdAt(),
});

export const deckItems = sqliteTable(
  "deck_items",
  {
    deckId: text("deck_id").notNull().references(() => decks.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.deckId, t.postId] })],
);

export const xpEvents = sqliteTable(
  "xp_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    reason: text("reason").notNull(),
    courseId: text("course_id"),
    postId: text("post_id"),
    createdAt: createdAt(),
  },
  (t) => [index("xp_user_time_idx").on(t.userId, t.createdAt)],
);

export const userBadges = sqliteTable(
  "user_badges",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    badge: text("badge").notNull(),
    earnedAt: integer("earned_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.badge] })],
);

export const dailyActivity = sqliteTable(
  "daily_activity",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    day: text("day").notNull(), // YYYY-MM-DD
    answered: integer("answered").notNull().default(0),
    correct: integer("correct").notNull().default(0),
    reviewed: integer("reviewed").notNull().default(0),
    xp: integer("xp").notNull().default(0),
    activeMs: integer("active_ms").notNull().default(0),
    goalMet: integer("goal_met", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

export const assistantThreads = sqliteTable(
  "assistant_threads",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("New conversation"),
    courseId: text("course_id"),
    createdAt: createdAt(),
    updatedAt: integer("updated_at"),
  },
  (t) => [index("threads_user_idx").on(t.userId)],
);

export interface Citation {
  n: number;
  documentId: string | null;
  documentTitle: string;
  locator: string;
  excerpt: string;
  postId?: string;
}

export const assistantMessages = sqliteTable(
  "assistant_messages",
  {
    id: id(),
    threadId: text("thread_id").notNull().references(() => assistantThreads.id, { onDelete: "cascade" }),
    role: text("role").$type<"user" | "assistant">().notNull(),
    content: text("content").notNull(),
    citations: text("citations", { mode: "json" }).$type<Citation[]>(),
    engine: text("engine"),
    createdAt: createdAt(),
  },
  (t) => [index("messages_thread_idx").on(t.threadId)],
);

export type User = typeof users.$inferSelect;
export type Course = typeof courses.$inferSelect;
export type Topic = typeof topics.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type DocumentRow = typeof documents.$inferSelect;
export type DocSection = typeof docSections.$inferSelect;
export type SrsCard = typeof srsCards.$inferSelect;
export type Exam = typeof exams.$inferSelect;
export type PracticeExam = typeof practiceExams.$inferSelect;
export type GenerationJob = typeof generationJobs.$inferSelect;
export type TopicMasteryRow = typeof topicMastery.$inferSelect;
