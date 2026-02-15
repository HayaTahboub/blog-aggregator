import { db } from "..";
import { feedFollows, feeds, users } from "../schema";
import { and, eq } from "drizzle-orm";

// Type for joined results
export type FeedFollowWithInfo = {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  userName: string;
  feedName: string;
};

// Insert a new feed follow and return it with user/feed info
export async function createFeedFollow(userId: string, feedId: string): Promise<FeedFollowWithInfo> {
  const [newFollow] = await db.insert(feedFollows).values({ userId, feedId }).returning();

  const [fullFollow] = await db
    .select({
      id: feedFollows.id,
      createdAt: feedFollows.createdAt,
      updatedAt: feedFollows.updatedAt,
      userName: users.name,
      feedName: feeds.name,
    })
    .from(feedFollows)
    .innerJoin(users, eq(users.id, feedFollows.userId))
    .innerJoin(feeds, eq(feeds.id, feedFollows.feedId))
    .where(eq(feedFollows.id, newFollow.id));

  return fullFollow;
}

// Get all feed follows for a user
export async function getFeedFollowsForUser(userId: string): Promise<FeedFollowWithInfo[]> {
  return db
    .select({
      id: feedFollows.id,
      createdAt: feedFollows.createdAt,
      updatedAt: feedFollows.updatedAt,
      userName: users.name,
      feedName: feeds.name,
    })
    .from(feedFollows)
    .innerJoin(users, eq(users.id, feedFollows.userId))
    .innerJoin(feeds, eq(feeds.id, feedFollows.feedId))
    .where(eq(feedFollows.userId, userId));
}

export async function deleteFeedFollow(userId: string, feedUrl: string) {
  // First, find the feed by URL
  const feedsResult = await db.select().from(feeds).where(eq(feeds.url, feedUrl));
  const feed = feedsResult[0];
  if (!feed) throw new Error("Feed not found");

  // Delete the feed follow record
  const result = await db
    .delete(feedFollows)
    .where(
      and(
        eq(feedFollows.userId, userId),
        eq(feedFollows.feedId, feed.id)
      )
    )
    .returning();

  if (result.length === 0) {
    throw new Error("You are not following this feed");
  }

  return {
    userId,
    feedId: feed.id,
    feedName: feed.name,
  };
}
