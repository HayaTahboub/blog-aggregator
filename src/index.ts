import { setUser, readConfig } from "./config.js";
import { fetchFeed } from "./lib/rss/fetchFeed.js";
import { createFeed, printFeed, getAllFeeds, printFeeds, getFeedByUrl } from "./lib/db/queries/feeds.js";
import {
  createUser,
  getUserByName,
  deleteAllUsers,
  getUsers,
} from "./lib/db/queries/users.js";
import { createFeedFollow, getFeedFollowsForUser, deleteFeedFollow } from "./lib/db/queries/feedFollows.js";
import { scrapeFeeds } from "./lib/rss/scraper.js";
import { getPostsForUser } from "./lib/db/queries/posts.js";

// ---- Logged-in Middleware ----

import type { User } from "./lib/db/schema"; // make sure this points to your User type

type UserCommandHandler = (
  cmdName: string,
  user: User,
  ...args: string[]
) => Promise<void>;

type MiddlewareLoggedIn = (handler: UserCommandHandler) => CommandHandler;

const middlewareLoggedIn: MiddlewareLoggedIn = (handler) => {
  return async (cmdName: string, ...args: string[]) => {
    const config = readConfig();
    const currentUserName = config.currentUserName;
    if (!currentUserName) throw new Error("No user logged in");

    const user = await getUserByName(currentUserName);
    if (!user) throw new Error("User not found");

    await handler(cmdName, user, ...args);
  };
};


// ---- Types ----

type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;


type CommandsRegistry = Record<string, CommandHandler>;

// ---- Command Functions ----

function registerCommand(
  registry: CommandsRegistry,
  cmdName: string,
  handler: CommandHandler
): void {
  registry[cmdName] = handler;
}

async function handlerRegister(
  cmdName: string,
  ...args: string[]
): Promise<void> {
  if (args.length === 0) {
    throw new Error("Username is required");
  }

  const username = args[0];

  const existingUser = await getUserByName(username);
  if (existingUser) {
    throw new Error("User already exists");
  }

  const user = await createUser(username);

  setUser(username);

  console.log("User created successfully!");
  console.log(user);
}


async function runCommand(
  registry: CommandsRegistry,
  cmdName: string,
  ...args: string[]
): Promise<void> {
  const handler = registry[cmdName];

  if (!handler) {
    throw new Error(`Unknown command: ${cmdName}`);
  }

  await handler(cmdName, ...args);
}


// ---- Login Handler ----

async function handlerLogin(
  cmdName: string,
  ...args: string[]
): Promise<void> {
  if (args.length === 0) {
    throw new Error("Username is required");
  }

  const username = args[0];

  const user = await getUserByName(username);
  if (!user) {
    throw new Error("User does not exist");
  }

  setUser(username);

  console.log(`User set to ${username}`);
}

async function handlerReset(
  cmdName: string,
  ...args: string[]
): Promise<void> {
  try {
    await deleteAllUsers();
    console.log("Database reset successfully.");
  } catch (err) {
    console.error("Failed to reset database.");
    throw err;
  }
}

async function handlerUsers(
  cmdName: string,
  ...args: string[]
): Promise<void> {
  const users = await getUsers();
  const config = readConfig();

  for (const user of users) {
    if (user.name === config.currentUserName) {
      console.log(`* ${user.name} (current)`);
    } else {
      console.log(`* ${user.name}`);
    }
  }
}

async function handlerAgg(cmdName: string, ...args: string[]): Promise<void> {
  const durationStr = args[0] ?? "1m"; // default 1 minute
  const regex = /^(\d+)(ms|s|m|h)$/;
  const match = durationStr.match(regex);
  if (!match) throw new Error("Invalid duration format");

  const [, numStr, unit] = match;
  const num = parseInt(numStr, 10);

  let timeBetweenRequests = 0;
  switch (unit) {
    case "ms": timeBetweenRequests = num; break;
    case "s": timeBetweenRequests = num * 1000; break;
    case "m": timeBetweenRequests = num * 60 * 1000; break;
    case "h": timeBetweenRequests = num * 60 * 60 * 1000; break;
  }

  console.log(`Collecting feeds every ${durationStr}`);

  // Run once immediately
  scrapeFeeds().catch(err => console.error(err));

  const interval = setInterval(() => {
    scrapeFeeds().catch(err => console.error(err));
  }, timeBetweenRequests);

  // Handle Ctrl+C
  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("\nShutting down feed aggregator...");
      clearInterval(interval);
      resolve();
    });
  });
}

const handlerAddFeed: UserCommandHandler = async (cmdName, user, ...args) => {
  if (args.length < 2) throw new Error("Usage: addfeed <name> <url>");
  const [name, url] = args;

  // Create feed
  const feed = await createFeed(name, url, user.id);

  // Print feed info
  printFeed(feed, user);

  // Automatically follow the feed
  const follow = await createFeedFollow(user.id, feed.id);
  console.log(`${user.name} now follows ${feed.name}`);
};


async function handlerListFeeds(cmdName: string, ...args: string[]): Promise<void> {
  const feeds = await getAllFeeds();
  if (feeds.length === 0) {
    console.log("No feeds found.");
    return;
  }
  printFeeds(feeds);
}

const handlerFollow: UserCommandHandler = async (cmdName, user, ...args) => {
  if (args.length < 1) throw new Error("Usage: follow <feed-url>");
  const feedUrl = args[0];

  const feed = await getFeedByUrl(feedUrl);
  if (!feed) throw new Error("Feed not found");

  const follow = await createFeedFollow(user.id, feed.id);
  console.log(`${user.name} now follows ${feed.name}`);
};


const handlerFollowing: UserCommandHandler = async (cmdName, user, ...args) => {
  const follows = await getFeedFollowsForUser(user.id);
  if (follows.length === 0) {
    console.log("You are not following any feeds.");
    return;
  }

  for (const f of follows) {
    console.log(`* ${f.feedName}`);
  }
};

const handlerUnfollow: UserCommandHandler = async (cmdName, user, ...args) => {
  if (args.length < 1) throw new Error("Usage: unfollow <feed-url>");
  const feedUrl = args[0];

  const result = await deleteFeedFollow(user.id, feedUrl);
  console.log(`${user.name} has unfollowed ${result.feedName}`);
};

async function handlerBrowse(cmdName: string, ...args: string[]): Promise<void> {
  const config = readConfig();
  const currentUserName = config.currentUserName;
  if (!currentUserName) throw new Error("No user logged in");

  const user = await getUserByName(currentUserName);
  if (!user) throw new Error("User not found");

  const limit = args[0] ? parseInt(args[0], 10) : 2;

  const posts = await getPostsForUser(user.id, limit);

  if (posts.length === 0) {
    console.log("No posts found.");
    return;
  }

  for (const post of posts) {
    console.log(`* [${post.feedName}] ${post.title} - ${post.url}`);
    if (post.description) console.log(`  ${post.description}`);
    if (post.publishedAt) console.log(`  Published at: ${post.publishedAt}`);
    console.log("");
  }
}

// ---- Main ----

async function main() {
  const registry: CommandsRegistry = {};

  registerCommand(registry, "register", handlerRegister);
  registerCommand(registry, "login", handlerLogin);
  registerCommand(registry, "reset", handlerReset);
  registerCommand(registry, "users", handlerUsers);
  registerCommand(registry, "agg", handlerAgg);
  registerCommand(registry, "feeds", handlerListFeeds);
  registerCommand(registry, "addfeed", middlewareLoggedIn(handlerAddFeed));
  registerCommand(registry, "follow", middlewareLoggedIn(handlerFollow));
  registerCommand(registry, "following", middlewareLoggedIn(handlerFollowing));
  registerCommand(registry, "unfollow", middlewareLoggedIn(handlerUnfollow));
  registerCommand(registry, "browse", handlerBrowse);


  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.error("Not enough arguments provided");
    process.exit(1);
  }

  const cmdName = args[0];
  const cmdArgs = args.slice(1);

  try {
    await runCommand(registry, cmdName, ...cmdArgs);
    process.exit(0);
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }
}

main();
