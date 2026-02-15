import { XMLParser } from "fast-xml-parser";

export type RSSItem = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
};

export type RSSFeed = {
  channel: {
    title: string;
    link: string;
    description: string;
    item: RSSItem[];
  };
};

export async function fetchFeed(feedURL: string): Promise<RSSFeed> {
  // Fetch XML string
  const res = await fetch(feedURL, {
    headers: {
      "User-Agent": "gator",
    },
  });

  const xml = await res.text();

  // Parse XML
  const parser = new XMLParser({ ignoreAttributes: false });
  const parsed = parser.parse(xml);

  // Verify channel exists
  if (!parsed.rss || !parsed.rss.channel) {
    throw new Error("Invalid RSS feed: missing channel");
  }

  const channel = parsed.rss.channel;

  // Extract channel metadata
  const title = channel.title ?? "";
  const link = channel.link ?? "";
  const description = channel.description ?? "";

  // Extract items
  let items: RSSItem[] = [];

  if (channel.item) {
    if (Array.isArray(channel.item)) {
      items = channel.item.map((i: any) => ({
        title: i.title,
        link: i.link,
        description: i.description,
        pubDate: i.pubDate,
      })).filter((i: any) => i.title && i.link && i.description && i.pubDate);
    } else if (typeof channel.item === "object") {
      const i = channel.item;
      if (i.title && i.link && i.description && i.pubDate) {
        items.push({
          title: i.title,
          link: i.link,
          description: i.description,
          pubDate: i.pubDate,
        });
      }
    }
  }

  return {
    channel: {
      title,
      link,
      description,
      item: items,
    },
  };
}
