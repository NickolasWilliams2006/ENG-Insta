-- Full-text search indexes (BM25) maintained by application code.
CREATE VIRTUAL TABLE IF NOT EXISTS `section_fts` USING fts5(
  `heading`, `text`,
  `section_id` UNINDEXED, `document_id` UNINDEXED, `owner_id` UNINDEXED, `course_id` UNINDEXED,
  tokenize = 'porter unicode61'
);
--> statement-breakpoint
CREATE VIRTUAL TABLE IF NOT EXISTS `post_fts` USING fts5(
  `title`, `body`,
  `post_id` UNINDEXED,
  tokenize = 'porter unicode61'
);
