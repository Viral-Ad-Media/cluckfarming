import Link from "next/link";
import { scoreBand } from "@/lib/seo";

export function PageTitle({ title, action }: { title: string; action?: { href: string; label: string } }) {
  return (
    <>
      <h1 className="wpa-title">{title}</h1>
      {action && (
        <Link href={action.href} className="wpa-title-action">
          {action.label}
        </Link>
      )}
      <hr className="wpa-header-end" />
    </>
  );
}

export function Notice({ type = "success", children }: { type?: "success" | "error" | "warning" | "info"; children: React.ReactNode }) {
  return (
    <div className={`notice notice-${type}`} role={type === "error" ? "alert" : "status"}>
      <p>{children}</p>
    </div>
  );
}

/** Shows ?message=… left by a server action redirect. */
export function MessageNotice({ message }: { message?: string | string[] }) {
  const m = Array.isArray(message) ? message[0] : message;
  return m ? <Notice>{m}</Notice> : null;
}

export function ScorePill({ score, keyword }: { score: number; keyword?: string }) {
  if (!keyword) return <span className="seo-score none" title="No focus keyword set">N/A</span>;
  return <span className={`seo-score ${scoreBand(score)}`}>{score} / 100</span>;
}

export function wpDate(d: Date) {
  const date = d.toLocaleDateString("en-CA", { timeZone: "UTC" }).replace(/-/g, "/");
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).toLowerCase();
  return `${date} at ${time}`;
}

export function niceDate(d: Date) {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function Pagination({ page, pages, total, href }: { page: number; pages: number; total: number; href: (p: number) => string }) {
  return (
    <div className="tablenav-pages">
      <span>{total} {total === 1 ? "item" : "items"}</span>
      {pages > 1 && (
        <>
          {page > 1 ? <Link href={href(1)} aria-label="First page">«</Link> : <span className="disabled">«</span>}
          {page > 1 ? <Link href={href(page - 1)} aria-label="Previous page">‹</Link> : <span className="disabled">‹</span>}
          <span>
            {page} of {pages}
          </span>
          {page < pages ? <Link href={href(page + 1)} aria-label="Next page">›</Link> : <span className="disabled">›</span>}
          {page < pages ? <Link href={href(pages)} aria-label="Last page">»</Link> : <span className="disabled">»</span>}
        </>
      )}
    </div>
  );
}

export function sp(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] ?? "" : v ?? "";
}
