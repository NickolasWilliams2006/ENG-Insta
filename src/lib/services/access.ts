import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { Post } from "@/lib/db/schema";
import { ApiError } from "@/lib/api";
import { canView, viewerGraph } from "@/lib/posts/view";

/** Loads a post the user is allowed to see, or throws 404 (never reveals private posts). */
export function loadViewablePost(postId: string, userId: string): Post {
  const post = db.select().from(schema.posts).where(eq(schema.posts.id, postId)).get();
  if (!post) throw new ApiError(404, "Post not found");
  const { following, groups } = viewerGraph(userId);
  if (!canView(post, userId, following, groups)) throw new ApiError(404, "Post not found");
  return post;
}

export function loadOwnPost(postId: string, userId: string): Post {
  const post = db.select().from(schema.posts).where(eq(schema.posts.id, postId)).get();
  if (!post || post.authorId !== userId) throw new ApiError(404, "Post not found");
  return post;
}

export function loadOwnCourse(courseId: string, userId: string) {
  const course = db.select().from(schema.courses).where(eq(schema.courses.id, courseId)).get();
  if (!course || course.ownerId !== userId) throw new ApiError(404, "Course not found");
  return course;
}

/** A course the user can add content to: one they own. Sample courses get a personal copy-free link via enrollment. */
export function loadAccessibleCourse(courseId: string, userId: string) {
  const course = db.select().from(schema.courses).where(eq(schema.courses.id, courseId)).get();
  if (!course || (course.ownerId !== userId && course.visibility !== "public")) throw new ApiError(404, "Course not found");
  return course;
}

/** A course the user may upload into: one they own, or a public course they're enrolled in. */
export function loadOwnCourseOrEnrolled(courseId: string, userId: string) {
  const course = db.select().from(schema.courses).where(eq(schema.courses.id, courseId)).get();
  if (!course) throw new ApiError(400, "Choose a course");
  if (course.ownerId === userId) return course;
  const enrolled = db
    .select()
    .from(schema.enrollments)
    .where(and(eq(schema.enrollments.userId, userId), eq(schema.enrollments.courseId, courseId)))
    .get();
  if (course.visibility === "public" && enrolled) return course;
  throw new ApiError(404, "Course not found");
}
