import { db } from "..";
import { feedFollows, feeds, posts } from "../schema";
import { eq, desc } from "drizzle-orm";


export async function createPost(data: {
  title: string;
  url: string;
  description?: string;
  publishedAt?: Date;
  feedId: string;
}) {
  const [post] = await db.insert(posts).values(data).returning();
  return post;
}

export async function getPostsForUser(userId: string, limit: number = 2) {
  const userPosts = await db
    .select({
      title: posts.title,
      url: posts.url,
      description: posts.description,
      publishedAt: posts.publishedAt,
      feedName: feeds.name,
    })
    .from(posts)
    .innerJoin(feeds, eq(posts.feedId, feeds.id))
    .innerJoin(feedFollows, eq(feedFollows.feedId, feeds.id))
    .where(eq(feedFollows.userId, userId))
    .orderBy(desc(posts.publishedAt))
    .limit(limit);

  return userPosts;
}
