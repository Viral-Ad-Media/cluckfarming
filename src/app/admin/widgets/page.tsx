import { asc } from "drizzle-orm";
import { db } from "@/db";
import { affiliateProducts } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { getMenusAndWidgets } from "@/lib/settings";
import { PageTitle } from "../_components/ui";
import { WidgetEditor } from "./widget-editor";

export const metadata = { title: "Widgets" };

export default async function Widgets() {
  await requireAdmin();
  const [{ sidebar, footerWidgets }, products] = await Promise.all([
    getMenusAndWidgets(),
    db.select({ id: affiliateProducts.id, name: affiliateProducts.name }).from(affiliateProducts).orderBy(asc(affiliateProducts.name)),
  ]);
  return (
    <>
      <PageTitle title="Widgets" />
      <WidgetEditor initial={{ sidebar, footer: footerWidgets }} products={products} />
    </>
  );
}
