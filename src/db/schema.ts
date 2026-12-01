import {
  boolean,
  customType,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

/* ---------- Better Auth tables ---------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** WordPress-style role: administrator, editor or author. */
  role: text("role").notNull().default("administrator"),
  bio: text("bio").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/* ---------- Blog ---------- */

export const POST_STATUSES = ["draft", "pending", "published", "trash"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export const posts = pgTable(
  "posts",
  {
    id: serial("id").primaryKey(),
    /** "post" (blog article) or "page" (static page such as About). */
    type: text("type", { enum: ["post", "page"] }).notNull().default("post"),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    /** Markdown body. Rendered without raw HTML, so it can't inject scripts. */
    content: text("content").notNull().default(""),
    coverImage: text("cover_image"),
    coverImageAlt: text("cover_image_alt").notNull().default(""),
    /** Category slug (see the categories table). Pages ignore it. */
    category: text("category").notNull().default("general"),
    status: text("status", { enum: POST_STATUSES }).notNull().default("draft"),
    authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
    /* Rank Math-style SEO fields */
    focusKeyword: text("focus_keyword").notNull().default(""),
    seoTitle: text("seo_title").notNull().default(""),
    metaDescription: text("meta_description").notNull().default(""),
    canonicalUrl: text("canonical_url").notNull().default(""),
    noindex: boolean("noindex").notNull().default(false),
    /** Show the table of contents box at the top of the post. */
    showToc: boolean("show_toc").notNull().default(true),
    seoScore: integer("seo_score").notNull().default(0),
    /** Hash of the content/posts/*.md file last loaded into this row. */
    seededHash: text("seeded_hash"),
    seededAt: timestamp("seeded_at"),
    publishedAt: timestamp("published_at").notNull().defaultNow(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("posts_status_published_idx").on(t.status, t.publishedAt),
    index("posts_type_idx").on(t.type),
  ],
);

export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
});

export const tags = pgTable("tags", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
});

export const postTags = pgTable(
  "post_tags",
  {
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.tagId] })],
);

/**
 * Media library. Uploaded files are stored in the database (served from
 * /media/[id]/[filename]); images that ship with the site in public/uploads
 * have a `url` and no `data`.
 */
export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  url: text("url"),
  mimeType: text("mime_type").notNull(),
  size: integer("size").notNull().default(0),
  width: integer("width"),
  height: integer("height"),
  alt: text("alt").notNull().default(""),
  caption: text("caption").notNull().default(""),
  data: bytea("data"),
  uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Media = typeof media.$inferSelect;

/** Site options (General, Reading, SEO settings). */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

/** Emails an administrator added under Users > Add New, allowed to sign up. */
export const userInvites = pgTable("user_invites", {
  email: text("email").primaryKey(),
  role: text("role").notNull().default("editor"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Snapshots taken on every save, plus one autosave per user per post. */
export const postRevisions = pgTable(
  "post_revisions",
  {
    id: serial("id").primaryKey(),
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
    autosave: boolean("autosave").notNull().default(false),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    content: text("content").notNull().default(""),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("post_revisions_post_idx").on(t.postId, t.createdAt)],
);

export type PostRevision = typeof postRevisions.$inferSelect;

/** Affiliate products, inserted into posts with the ::product{id=…} block. */
export const affiliateProducts = pgTable("affiliate_products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  /** Where the image and buttons link to (the affiliate URL). */
  url: text("url").notNull(),
  image: text("image").notNull().default(""),
  imageAlt: text("image_alt").notNull().default(""),
  description: text("description").notNull().default(""),
  price: text("price").notNull().default(""),
  /** 0–5, in half steps; 0 hides the stars. */
  rating: integer("rating_x10").notNull().default(0),
  badge: text("badge").notNull().default(""),
  buttonText: text("button_text").notNull().default("Check price"),
  /** One per line. */
  pros: text("pros").notNull().default(""),
  cons: text("cons").notNull().default(""),
  /** How the box looks: layout, colours, border. See AffiliateDesign in lib/affiliate.ts. */
  design: text("design").notNull().default("{}"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type AffiliateProduct = typeof affiliateProducts.$inferSelect;

/** Redirect manager. Applied by src/proxy.ts. */
export const redirects = pgTable("redirects", {
  id: serial("id").primaryKey(),
  /** Path starting with "/", e.g. /old-post. */
  source: text("source").notNull().unique(),
  destination: text("destination").notNull().default(""),
  /** 301, 302, 307 or 410 (gone). */
  code: integer("code").notNull().default(301),
  enabled: boolean("enabled").notNull().default(true),
  hits: integer("hits").notNull().default(0),
  lastHitAt: timestamp("last_hit_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Redirect = typeof redirects.$inferSelect;
