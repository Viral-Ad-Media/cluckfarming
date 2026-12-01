import type { Metadata } from "next";
import "@fontsource-variable/roboto";
import "@fontsource-variable/roboto-slab";
import "./globals.css";
import { getSettings } from "@/lib/settings";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${s.blogname}: ${s.blogdescription.toLowerCase()}`,
      template: `%s ${s.title_separator} ${s.blogname}`,
    },
    description: s.home_meta_description,
    openGraph: { siteName: s.blogname, type: "website" },
    robots: s.blog_public === "1" ? undefined : { index: false, follow: false },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
