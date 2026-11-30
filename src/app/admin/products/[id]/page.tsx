import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { affiliateProducts } from "@/db/schema";
import { productColumns } from "@/lib/products";
import { requireCap } from "@/lib/session";
import { imageOptions } from "../../_components/media-options";
import { ProductForm } from "../../_components/product-form";
import { MessageNotice, PageTitle } from "../../_components/ui";

export const metadata = { title: "Edit Product" };

export default async function EditProduct({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireCap("manage_products");
  const { id } = await params;
  const q = await searchParams;
  const [product] = await db.select(productColumns).from(affiliateProducts).where(eq(affiliateProducts.id, Number(id) || 0)).limit(1);
  if (!product) notFound();
  return (
    <>
      <PageTitle title="Edit Affiliate Product" action={{ href: "/admin/products/new", label: "Add New Product" }} />
      <MessageNotice message={q.message} />
      <ProductForm key={product.design + product.name} product={product} media={await imageOptions()} />
    </>
  );
}
