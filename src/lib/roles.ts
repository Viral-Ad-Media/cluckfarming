/** WordPress-style roles and what each may do. Shared by server and client code. */
export const ROLES = {
  administrator: "Administrator",
  editor: "Editor",
  author: "Author",
  contributor: "Contributor",
  subscriber: "Subscriber",
} as const;
export type Role = keyof typeof ROLES;

export type Capability =
  | "read"
  | "edit_posts" // write own posts (contributors submit them for review)
  | "publish_posts"
  | "upload_files"
  | "edit_others_posts"
  | "edit_pages"
  | "manage_categories"
  | "manage_products"
  | "manage_options" // settings, users, menus, widgets, redirects, import/export
  | "list_users";

const CAPS: Record<Role, Capability[]> = {
  administrator: [
    "read", "edit_posts", "publish_posts", "upload_files", "edit_others_posts", "edit_pages",
    "manage_categories", "manage_products", "manage_options", "list_users",
  ],
  editor: [
    "read", "edit_posts", "publish_posts", "upload_files", "edit_others_posts", "edit_pages",
    "manage_categories", "manage_products",
  ],
  author: ["read", "edit_posts", "publish_posts", "upload_files"],
  contributor: ["read", "edit_posts"],
  subscriber: ["read"],
};

export function toRole(r: unknown): Role {
  return typeof r === "string" && r in ROLES ? (r as Role) : "subscriber";
}

export function can(role: Role, cap: Capability) {
  return CAPS[role].includes(cap);
}
