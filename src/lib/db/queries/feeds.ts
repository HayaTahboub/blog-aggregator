import { db } from "..";
import { feeds, users } from "../schema";
import { Feed, User } from "../schema"; // import types
import { eq, sql } from "drizzle-orm";

export function printFeed(feed: Feed, user: User) {
  console.log(`Feed: ${feed.name}`);
  console.log(`URL: ${feed.url}`);
  console.log(`User: ${user.name}`);
  console.log(`Created At: ${feed.createdAt}`);
  console.log(`Updated At: ${feed.updatedAt}`);
}

type FeedWithUser = {
  feedName: string;
  feedUrl: string;
  userName: string | null;
};

export function printFeeds(feeds: FeedWithUser[]) {
  for (const f of feeds) {
    console.log(`Feed: ${f.feedName}`);
    console.log(`URL: ${f.feedUrl}`);
    console.log(`User: ${f.userName}`);
    console.log("------");
  }
}


export async function createFeed(name: string, url: string, userId: string) {
  const [result] = await db.insert(feeds).values({ name, url, userId }).returning();
  return result;
}


export async function getAllFeeds(): Promise<FeedWithUser[]> {
  const result = await db
    .select({
      feedName: feeds.name,
      feedUrl: feeds.url,
      userName: users.name,
    })
    .from(feeds)
    .leftJoin(users, eq(users.id, feeds.userId));

  return result;
}

export async function getFeedByUrl(url: string) {
  const [feed] = await db
    .select()
    .from(feeds)
    .where(eq(feeds.url, url));

  return feed; // Type will be Feed | undefined
}

export async function markFeedFetched(feedId: string) {
  const now = new Date();
  await db
    .update(feeds)
    .set({ lastFetchedAt: now, updatedAt: now })
    .where(eq(feeds.id, feedId));
}

export async function getNextFeedToFetch() {
  const [feed] = await db
    .select()
    .from(feeds)
    .orderBy(sql`last_fetched_at ASC NULLS FIRST`)
    .limit(1);

  return feed;
}

