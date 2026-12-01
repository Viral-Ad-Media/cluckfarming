import "server-only";
import { inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { affiliateProducts } from "@/db/schema";
import type { ProductView } from "./affiliate";

export const PRODUCTS_TAG = "products";

export const productColumns = {
  id: affiliateProducts.id,
  name: affiliateProducts.name,
  url: affiliateProducts.url,
  image: affiliateProducts.image,
  imageAlt: affiliateProducts.imageAlt,
  description: affiliateProducts.description,
  price: affiliateProducts.price,
  rating: affiliateProducts.rating,
  badge: affiliateProducts.badge,
  buttonText: affiliateProducts.buttonText,
  pros: affiliateProducts.pros,
  cons: affiliateProducts.cons,
  design: affiliateProducts.design,
};

export async function getProductsByIds(ids: number[]): Promise<Record<number, ProductView>> {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");
  const unique = [...new Set(ids)].filter((n) => Number.isInteger(n) && n > 0);
  if (!unique.length) return {};
  const rows = await db.select(productColumns).from(affiliateProducts).where(inArray(affiliateProducts.id, unique));
  return Object.fromEntries(rows.map((r) => [r.id, r]));
}
