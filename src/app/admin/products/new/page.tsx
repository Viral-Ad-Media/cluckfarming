import { requireCap } from "@/lib/session";
import { imageOptions } from "../../_components/media-options";
import { ProductForm } from "../../_components/product-form";
import { PageTitle } from "../../_components/ui";

export const metadata = { title: "Add New Product" };

export default async function NewProduct() {
  await requireCap("manage_products");
  return (
    <>
      <PageTitle title="Add New Affiliate Product" />
      <ProductForm media={await imageOptions()} />
    </>
  );
}
