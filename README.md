# CluckFarming

The CluckFarming blog rebuilt on Next.js 16 (App Router, Cache Components), Tailwind CSS 4, a Neon Postgres database (Drizzle ORM) and Better Auth.

It replaces the old WordPress site, which was compromised. Nothing executable was carried over from the WordPress backup. Only the logo, brand colours/fonts and a curated set of images in `public/uploads/` were reused. The 14 articles in `content/posts/` were newly written for the original post URLs.

## Setup

1. Create a Neon project and copy the pooled connection string.
2. `cp .env.example .env.local` and fill in `DATABASE_URL`, `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), `BETTER_AUTH_URL` and `ADMIN_EMAILS`.
3. Install and prepare the database:

   ```bash
   npm install
   npm run db:migrate   # create tables from drizzle/*.sql
   npm run db:seed      # load content/posts/*.md (safe to re-run)
   npm run dev
   ```

4. Open `/sign-in`, choose "Create your editor account" with an email listed in `ADMIN_EMAILS`. Only those emails can sign up.

## How it works

- **Public pages:** `/`, `/blog`, `/category/[slug]` and posts at the old WordPress permalinks (`/YYYY/MM/DD/slug`). Post reads are cached with `use cache` and refreshed via `updateTag("posts")` whenever an editor saves.
- **Editor:** `/admin` lists all posts. Create and edit posts in Markdown with a live preview, set draft/published, topic, date and cover image. Drafts never appear publicly.
- **Safety:** Markdown is rendered without raw HTML, so post bodies cannot inject scripts. Every admin page and server action checks the session (`src/lib/session.ts`); `src/proxy.ts` is only a fast redirect.
- **Old URLs:** redirects for the old category and duplicate URLs live in `next.config.ts`. `/wp-admin` and `/wp-login.php` go to the editor.

## Deploying

Works on Vercel (or any Node host). Set the same environment variables there, with `BETTER_AUTH_URL` and `NEXT_PUBLIC_SITE_URL` set to the production domain.

`npm run build` applies any pending migrations and, if the posts table is empty, loads the starter posts before building. So a fresh database is set up on the first deploy, and later deploys never overwrite posts changed in the editor.

After changing `src/db/schema.ts`, run `npm run db:generate` and commit the new file in `drizzle/`.

## Not done yet

- Image uploads from the editor. Cover images are paths under `/uploads/`; for uploads, add Vercel Blob or similar.
- Many images in the old backup came from stock and news sites (Getty, Shutterstock, AP in the file names). Only images that looked original or generic were reused; check rights before adding more.
