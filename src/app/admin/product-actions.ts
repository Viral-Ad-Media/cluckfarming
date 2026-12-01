"use server";

import { eq, inArray } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { affiliateProducts } from "@/db/schema";
import { DEFAULT_DESIGN, type AffiliateDesign } from "@/lib/affiliate";
import { PRODUCTS_TAG } from "@/lib/products";
import { requireCap } from "@/lib/session";

const url = z
  .string()
  .trim()
  .refine((v) => /^https?:\/\//i.test(v), "Product URL must start with https://");
const img = z
  .string()
  .trim()
  .refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//i.test(v), "Image must be a /path or https:// URL");

const Input = z.object({
  name: z.string().trim().min(1, "Add a product name").max(200),
  url,
  image: img,
  imageAlt: z.string().trim().max(250),
  description: z.string().trim().max(1500),
  price: z.string().trim().max(60),
  rating: z.coerce.number().min(0).max(5),
  badge: z.string().trim().max(40),
  buttonText: z.string().trim().max(60),
  pros: z.string().max(2000),
  cons: z.string().max(2000),
  design: z.string(),
});

export type ProductState = { error?: string };

function cleanDesign(json: string): string {
  let d: Partial<AffiliateDesign> = {};
  try {
    d = JSON.parse(json);
  } catch {}
  const color = (v: unknown, fb: string) => (typeof v === "string" && /^#[0-9a-f]{3,8}$/i.test(v) ? v : fb);
  const out: AffiliateDesign = {
    layout: ["horizontal", "vertical", "compact"].includes(d.layout as string) ? (d.layout as AffiliateDesign["layout"]) : DEFAULT_DESIGN.layout,
    imageSize: ["small", "medium", "large"].includes(d.imageSize as string) ? (d.imageSize as AffiliateDesign["imageSize"]) : DEFAULT_DESIGN.imageSize,
    accent: color(d.accent, DEFAULT_DESIGN.accent),
    background: color(d.background, DEFAULT_DESIGN.background),
    border: color(d.border, DEFAULT_DESIGN.border),
    radius: Math.min(40, Math.max(0, Number(d.radius) || 0)),
    buttonStyle: d.buttonStyle === "outline" ? "outline" : "solid",
    showRating: d.showRating !== false,
    showPrice: d.showPrice !== false,
    showProsCons: d.showProsCons !== false,
    showBadge: d.showBadge !== false,
    shadow: d.shadow !== false,
  };
  return JSON.stringify(out);
}

export async function saveProduct(_prev: ProductState, form: FormData): Promise<ProductState> {
  await requireCap("manage_products");
  const id = Number(form.get("id")) || null;
  const parsed = Input.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(". ") };
  const v = parsed.data;
  const values = {
    ...v,
    rating: Math.round(v.rating * 10),
    buttonText: v.buttonText || "Check price",
    design: cleanDesign(v.design),
    updatedAt: new Date(),
  };
  let pid = id;
  if (id) await db.update(affiliateProducts).set(values).where(eq(affiliateProducts.id, id));
  else [{ id: pid }] = await db.insert(affiliateProducts).values(values).returning({ id: affiliateProducts.id });
  updateTag(PRODUCTS_TAG);
  redirect(`/admin/products/${pid}?message=${encodeURIComponent(id ? "Product updated." : "Product created. Insert it into a post with the “product” button in the editor.")}`);
}

export async function deleteProducts(form: FormData) {
  await requireCap("manage_products");
  const [rowAction, rowId] = String(form.get("rowaction") ?? "").split(":");
  const ids = (rowAction ? [Number(rowId)] : form.getAll("ids").map(Number)).filter((n) => n > 0);
  if (ids.length && (rowAction || form.get("action") === "delete")) {
    await db.delete(affiliateProducts).where(inArray(affiliateProducts.id, ids));
    updateTag(PRODUCTS_TAG);
  }
  redirect(`/admin/products?message=${encodeURIComponent(`${ids.length} product(s) deleted.`)}`);
}
