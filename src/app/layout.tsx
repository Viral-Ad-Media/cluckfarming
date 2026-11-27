import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import "@fontsource-variable/roboto";
import "@fontsource-variable/roboto-slab";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CluckFarming: practical guides to raising chickens",
    template: "%s | CluckFarming",
  },
  description:
    "Breeds, feed, coops and flock care: straightforward guides for backyard keepers and small poultry farms.",
  openGraph: { siteName: "CluckFarming", type: "website" },
};

const nav = [
  { href: "/blog", label: "All guides" },
  { href: "/category/breeds", label: "Breeds" },
  { href: "/category/feed", label: "Feed" },
  { href: "/category/housing", label: "Coops" },
  { href: "/category/poultry-farming", label: "Farming" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-black/5 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" aria-label="CluckFarming home">
              <Image
                src="/uploads/2022/04/CluckFarming.png"
                alt="CluckFarming"
                width={1080}
                height={480}
                priority
                className="-my-4 h-20 w-auto"
              />
            </Link>
            <nav className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium">
              {nav.map((n) => (
                <Link key={n.href} href={n.href} className="text-ink hover:text-brand-green">
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="mt-16 bg-ink text-sm text-white/70">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 sm:flex-row sm:justify-between">
            <p>© CluckFarming. Practical poultry guides.</p>
            <p className="flex gap-4">
              <Link href="/blog" className="hover:text-white">Guides</Link>
              <Link href="/sitemap.xml" className="hover:text-white">Sitemap</Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
