import { fetchFeed } from "../rss/fetchFeed.js";
import { getNextFeedToFetch, markFeedFetched } from "../db/queries/feeds.js";
import { createPost } from "../db/queries/posts.js";

export async function scrapeFeeds() {
  const feed = await getNextFeedToFetch();
  if (!feed) return;

  console.log(`Fetching feed: ${feed.name} (${feed.url})`);
  await markFeedFetched(feed.id);

  const rss = await fetchFeed(feed.url);

  for (const item of rss.channel.item) {
    try {
      await createPost({
        title: item.title,
        url: item.link,
        description: item.description,
        publishedAt: new Date(item.pubDate),
        feedId: feed.id,
      });
      console.log(`Saved post: ${item.title}`);
    } catch (err) {
      // likely duplicate URL
      console.warn(`Skipping post (maybe duplicate): ${item.title}`);
    }
  }
}
