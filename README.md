# CluckFarming

The CluckFarming blog rebuilt on Next.js 16 (App Router, Cache Components), Tailwind CSS 4, a Neon Postgres database (Drizzle ORM) and Better Auth.

It replaces the old WordPress site, which was compromised. Nothing executable was carried over from the WordPress backup. Only the logo, brand colours/fonts and a curated set of images in `public/uploads/` were reused. The 14 articles in `content/posts/` were newly written for the original post URLs.

## Setup

1. Create a Neon project and copy the pooled connection string.
2. `cp .env.example .env.local` and fill in `DATABASE_URL`, `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), `BETTER_AUTH_URL` and `ADMIN_EMAILS`. For password reset emails, also set `RESEND_API_KEY` and `EMAIL_FROM` (a verified Resend sender).
3. Install and prepare the database:

   ```bash
   npm install
   npm run db:migrate   # create tables from drizzle/*.sql
   npm run db:seed      # load content/posts/*.md and public/uploads into the database
   npm run dev
   ```

4. Open `/sign-in`, choose **Register** with an email listed in `ADMIN_EMAILS`. Those emails become administrators. Everyone else is added by an administrator under **Users › Add New**.

## How it works

- **Public pages:** `/`, `/blog`, `/category/[slug]`, `/tag/[slug]`, pages at `/slug` and posts at the old WordPress permalinks (`/YYYY/MM/DD/slug`). Reads are cached with `use cache` and refreshed with `updateTag` whenever something is saved in the dashboard.
- **Dashboard (`/admin`):** a WordPress-style admin built from scratch (no WordPress code).
  - Posts and Pages with a classic editor (Visual/Text tabs), Publish box, categories, tags, featured image, revisions with compare and restore, and autosave every 60 seconds.
  - Editor blocks written as Markdown directives: `::product{id=3}`, `::button[Text]{href=/x}`, `::embed{url=…}` (YouTube/Vimeo), `:::gallery`, `::::columns`, `:::note{type=tip}`. The toolbar inserts them for you.
  - A Rank Math-style SEO box in the editor: focus keywords, live 0–100 score with grouped checks, snippet editor, noindex and canonical. Scores are stored and shown in the post list and under **Rank Math SEO**.
  - **Affiliate Products:** product image linked to the product URL, price, rating, badge, pros/cons and a design panel (layout, colours, border, button). Insert into posts or the sidebar widget. Links get `rel="sponsored nofollow"`.
  - Media library (files up to 50 MB, sent in 3 MB pieces and stored in the database) with crop, rotate, flip and resize.
  - Categories and Tags with bulk delete/merge, bulk edit of posts, Menus, Widgets, Users with the five WordPress roles, Profile, Settings, Tools › Import (WordPress WXR or JSON) and Export (JSON), and Rank Math › Redirections (301/302/307/410 with hit counts).
- **Sign in:** a WordPress-style login at `/sign-in` with **Lost your password?**. Reset links are emailed through Resend (`src/lib/email.ts`).
- **Safety:** Markdown is rendered without raw HTML, so post bodies cannot inject scripts. Every admin page and server action checks the user's role (`src/lib/session.ts`, `src/lib/roles.ts`); `src/proxy.ts` only does a fast redirect for signed-out visitors and applies the redirect rules.
- **SEO check:** `npx tsx scripts/seo-report.ts` scores every file in `content/posts/` and lists the checks that aren't green.

## Deploying

Works on Vercel (or any Node host). Set the same environment variables there, with `BETTER_AUTH_URL` and `NEXT_PUBLIC_SITE_URL` set to the production domain.

`npm run build` applies any pending migrations, then loads `content/posts/*.md`: every post on an empty database, and afterwards only files that changed since they were last loaded and that nobody has edited in the dashboard. Posts deleted in the dashboard are not brought back.

After changing `src/db/schema.ts`, run `npm run db:generate` and commit the new file in `drizzle/`.

## Not done yet

- Many images in the old backup came from stock and news sites (Getty, Shutterstock, AP in the file names). Only images that looked original or generic were reused; check rights before adding more.
- Comments, plugins and themes are out of scope; the dashboard covers content, SEO, media and site settings.

## Automation API

`/api/automation` is a small JSON API for scheduled jobs: list and read articles, add affiliate products, update an article body, save a new draft, and refresh cached pages. It is off until `AUTOMATION_TOKEN` is set (32+ characters, `openssl rand -hex 32`); callers send `Authorization: Bearer <token>`.

It never publishes, unpublishes, deletes or renames anything. Body updates return the previous body, and a body more than 40% shorter than the current one is refused unless `allowShrink` is sent. The routes are listed at the top of `src/lib/automation/handler.ts`, which is the same file in every site in the network; `src/lib/automation/site.ts` holds what is specific to this site.
