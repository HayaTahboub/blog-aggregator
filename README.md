# Gator CLI

Gator is a terminal-based CLI application that allows users to manage RSS feeds, follow/unfollow feeds, fetch posts, and view them in the terminal. It is built with **Node.js**, **TypeScript**, and **Drizzle ORM** (PostgreSQL).

---

## Features

- User registration and login
- Add, list, follow, and unfollow RSS feeds
- Fetch RSS feeds and store posts in the database
- Browse latest posts from followed feeds
- Reset database for development/testing
- CLI-first design with async/await support

---

## Requirements

- Node.js >= 18
- PostgreSQL
- npm or yarn

---

## Installation

1. Clone the repository:

```bash
git clone https://github.com/<your-username>/gator.git
cd gator 
```

2. Install dependencies:
```bash
npm install
```
3. Configure your database connection:
    Create a PostgreSQL database, e.g., gator.
    Create a .gatorconfig.json file in the root:
```bash
{
  "dbUrl": "postgres://username:password@localhost:5432/gator?sslmode=disable",
  "currentUserName": null
}
```
*Replace username and password with your PostgreSQL credentials.

3. Database Setup
Generate migrations and apply them:
```bash
npx drizzle-kit generate
npx drizzle-kit migrate
```
This will create the necessary tables:
    users
    feeds
    feed_follows
    posts


4. Run commands with:
```bash
npm run start <command> [args...]
```
5. Example Commands
    1. Register a user:
    ```bash
        npm run start register lane
    ```
    2. Login as a user:
    ```bash
        npm run start login lane
    ```
    3. Add a feed:
    ```bash
        npm run start addfeed "Boot.dev Blog" "https://blog.boot.dev/index.xml"
    ```
    4. Follow a feed:
    ```bash
        npm run start follow "https://blog.boot.dev/index.xml"
    ```
    5. Unfollow a feed:
    ```bash
        npm run start unfollow "https://blog.boot.dev/index.xml"
    ```
    6. List users:
    ```bash
        npm run start users
    ```
    7. List feeds:
    ```bash
        npm run start feeds
    ```
    8. View feeds you’re following:
    ```bash
        npm run start following
    ```
    9. Fetch RSS feeds (aggregator):
    ```bash
        npm run start agg 1m
    ```
    Fetches feeds every 1 minute. Ctrl+C to stop.
    10. Browse latest posts:
    ```bash
        npm run start browse 5
    ```
    Shows the latest 5 posts from feeds you follow. Defaults to 2 if no number is given.
    11. Reset database (development only):
    ```bash
        npm run start reset
    ```
