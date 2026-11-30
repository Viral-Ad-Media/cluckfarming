import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { settings } from "@/db/schema";
import {
  DEFAULT_FOOTER_MENU,
  DEFAULT_FOOTER_WIDGETS,
  DEFAULT_HEADER_MENU,
  DEFAULT_SIDEBAR,
  parseJson,
  type MenuItem,
  type Widget,
} from "./site-layout";

export const SETTINGS_TAG = "settings";

export const DEFAULT_SETTINGS = {
  /** Settings > General */
  blogname: "CluckFarming",
  blogdescription: "Practical guides to raising chickens",
  admin_email: "",
  timezone: "UTC",
  date_format: "F j, Y",
  default_category: "general",
  /** Settings > Reading */
  posts_per_page: "12",
  blog_public: "1",
  /** Rank Math > Titles & Meta */
  title_separator: "|",
  home_meta_description:
    "Breeds, feed, coops and flock care: straightforward guides for backyard keepers and small poultry farms.",
  /** Appearance > Menus and Widgets (JSON, see lib/site-layout.ts). Empty = defaults. */
  menu_header: "",
  menu_footer: "",
  widgets_sidebar: "",
  widgets_footer: "",
};

export type SiteSettings = typeof DEFAULT_SETTINGS;
export type SettingKey = keyof SiteSettings;

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");
  const rows = await db.select().from(settings);
  const out = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    if (r.key in out) out[r.key as SettingKey] = r.value;
  }
  return out;
}

export async function getMenusAndWidgets() {
  const s = await getSettings();
  return {
    header: parseJson<MenuItem[]>(s.menu_header, DEFAULT_HEADER_MENU),
    footer: parseJson<MenuItem[]>(s.menu_footer, DEFAULT_FOOTER_MENU),
    sidebar: parseJson<Widget[]>(s.widgets_sidebar, DEFAULT_SIDEBAR),
    footerWidgets: parseJson<Widget[]>(s.widgets_footer, DEFAULT_FOOTER_WIDGETS),
  };
}
