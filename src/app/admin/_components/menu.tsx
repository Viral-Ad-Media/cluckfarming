"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icons";
import { CollapseButton } from "./shell";

export type MenuEntry =
  | { sep: true }
  | { label: string; href: string; icon: string; badge?: number; sub?: { label: string; href: string; match?: string }[]; match?: string[] };

function isActive(path: string, href: string, exact = false) {
  if (exact || href === "/admin") return path === href;
  return path === href || path.startsWith(href + "/");
}

export function AdminMenu({ items }: { items: MenuEntry[] }) {
  const path = usePathname();
  return (
    <>
      <div className="wpa-menu-back" />
      <nav className="wpa-menu" aria-label="Main menu">
        <ul>
          {items.map((item, i) => {
            if ("sep" in item) return <li key={i} className="wpa-sep" aria-hidden />;
            const current =
              isActive(path, item.href) ||
              (item.match ?? []).some((m) => isActive(path, m)) ||
              (item.sub ?? []).some((s) => isActive(path, s.href));
            // The most specific submenu link wins (e.g. "Add New" over "All Posts").
            const subCurrent = (item.sub ?? [])
              .filter((s) => isActive(path, s.match ?? s.href, s.href === item.href))
              .sort((a, b) => b.href.length - a.href.length)[0];
            return (
              <li key={item.href} className={current ? "current" : undefined}>
                <Link href={item.href} className="wpa-menu-top" aria-current={current ? "page" : undefined}>
                  <Icon name={item.icon} />
                  <span>
                    {item.label}
                    {item.badge ? <span className="wpa-badge">{item.badge}</span> : null}
                  </span>
                </Link>
                {item.sub && item.sub.length > 0 && (
                  <ul className="wpa-sub">
                    {item.sub.map((s) => (
                      <li key={s.href}>
                        <Link href={s.href} className={current && subCurrent === s ? "current" : undefined}>
                          {s.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
          <li>
            <CollapseButton />
          </li>
        </ul>
      </nav>
    </>
  );
}
