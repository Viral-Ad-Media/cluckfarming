import Image from "next/image";
import Link from "next/link";
import { WidgetArea } from "@/components/widgets";
import { getMenusAndWidgets, getSettings } from "@/lib/settings";
import { safeHref, type MenuItem } from "@/lib/site-layout";

function MenuLink({ item, className }: { item: MenuItem; className: string }) {
  const href = safeHref(item.url);
  return href.startsWith("http") ? (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer">{item.label}</a>
  ) : (
    <Link href={href} className={className}>{item.label}</Link>
  );
}

async function Nav() {
  const { header } = await getMenusAndWidgets();
  return (
    <nav className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium">
      {header.map((item, i) =>
        item.children?.length ? (
          <div key={i} className="group relative">
            <MenuLink item={item} className="text-ink hover:text-brand-green" />
            <span aria-hidden className="ml-1 text-xs text-muted">▾</span>
            <div className="invisible absolute left-0 top-full z-30 min-w-48 rounded-lg bg-white py-2 opacity-0 shadow-lg ring-1 ring-black/10 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              {item.children.map((c, j) => (
                <MenuLink key={j} item={c} className="block px-4 py-1.5 text-ink hover:bg-black/5 hover:text-brand-green" />
              ))}
            </div>
          </div>
        ) : (
          <MenuLink key={i} item={item} className="text-ink hover:text-brand-green" />
        ),
      )}
    </nav>
  );
}

async function Footer() {
  const [s, { footer, footerWidgets }] = await Promise.all([getSettings(), getMenusAndWidgets()]);
  return (
    <footer className="mt-16 bg-ink text-sm text-white/70">
      {footerWidgets.length > 0 && (
        <div className="mx-auto max-w-6xl px-4 pt-10 text-ink">
          <WidgetArea widgets={footerWidgets} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" />
        </div>
      )}
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 sm:flex-row sm:justify-between">
        <p>© {s.blogname}. {s.blogdescription}.</p>
        <p className="flex flex-wrap gap-4">
          {footer.map((item, i) => (
            <MenuLink key={i} item={item} className="hover:text-white" />
          ))}
        </p>
      </div>
    </footer>
  );
}

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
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
          <Nav />
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
