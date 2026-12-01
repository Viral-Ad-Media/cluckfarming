import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { postRevisions, posts, user } from "@/db/schema";
import { can } from "@/lib/roles";
import { requireCap } from "@/lib/session";
import { restoreRevision } from "../actions";
import { PageTitle, sp, wpDate } from "./ui";

type Op = { kind: "same" | "del" | "ins"; text: string };

/** Line diff (longest common subsequence). Fine for post-sized texts. */
function diffLines(a: string, b: string): Op[] {
  const A = a.split("\n");
  const B = b.split("\n");
  if (A.length * B.length > 4_000_000) return [...A.map((t) => ({ kind: "del" as const, text: t })), ...B.map((t) => ({ kind: "ins" as const, text: t }))];
  const dp = Array.from({ length: A.length + 1 }, () => new Uint32Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--)
    for (let j = B.length - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < A.length && j < B.length) {
    if (A[i] === B[j]) {
      out.push({ kind: "same", text: A[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ kind: "del", text: A[i++] });
    else out.push({ kind: "ins", text: B[j++] });
  }
  while (i < A.length) out.push({ kind: "del", text: A[i++] });
  while (j < B.length) out.push({ kind: "ins", text: B[j++] });
  return out;
}

function DiffTable({ from, to }: { from: string; to: string }) {
  const ops = diffLines(from, to);
  // Pair deletions with following insertions so changed lines sit side by side.
  const rows: { left?: Op; right?: Op }[] = [];
  for (let k = 0; k < ops.length; k++) {
    const op = ops[k];
    if (op.kind === "same") rows.push({ left: op, right: op });
    else if (op.kind === "del") {
      const next = ops[k + 1];
      if (next?.kind === "ins") {
        rows.push({ left: op, right: next });
        k++;
      } else rows.push({ left: op });
    } else rows.push({ right: op });
  }
  const changed = rows.filter((r) => r.left?.kind !== "same");
  if (!changed.length) return <p>No differences.</p>;
  // Show changes with two lines of context.
  const keep = new Set<number>();
  rows.forEach((r, i) => {
    if (r.left?.kind !== "same") for (let d = -2; d <= 2; d++) keep.add(i + d);
  });
  return (
    <table className="diff">
      <tbody>
        {rows.map((r, i) =>
          keep.has(i) ? (
            <tr key={i}>
              <td className={r.left && r.left.kind !== "same" ? "del" : ""}>{r.left?.text}</td>
              <td className={r.right && r.right.kind !== "same" ? "ins" : ""}>{r.right?.text}</td>
            </tr>
          ) : keep.has(i - 1) ? (
            <tr key={i}>
              <td colSpan={2} style={{ color: "#8c8f94", textAlign: "center" }}>⋯</td>
            </tr>
          ) : null,
        )}
      </tbody>
    </table>
  );
}

export async function RevisionsPage({
  type,
  id,
  searchParams,
}: {
  type: "post" | "page";
  id: number;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const me = await requireCap(type === "page" ? "edit_pages" : "edit_posts");
  const [post] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!post || post.type !== type) notFound();
  if (type === "post" && !can(me.role, "edit_others_posts") && post.authorId !== me.id) redirect("/admin?denied=1");
  const revs = await db
    .select({
      id: postRevisions.id,
      title: postRevisions.title,
      content: postRevisions.content,
      autosave: postRevisions.autosave,
      createdAt: postRevisions.createdAt,
      author: user.name,
    })
    .from(postRevisions)
    .leftJoin(user, eq(user.id, postRevisions.authorId))
    .where(eq(postRevisions.postId, id))
    .orderBy(desc(postRevisions.createdAt), desc(postRevisions.id))
    .limit(100);

  const q = await searchParams;
  const selectedId = Number(sp(q.revision)) || revs[0]?.id;
  const idx = revs.findIndex((r) => r.id === selectedId);
  const selected = revs[idx];
  const editHref = `/admin/${type}s/${id}`;

  return (
    <>
      <PageTitle title={`Compare Revisions of “${post.title}”`} />
      <p>
        <Link href={editHref}>← Go to editor</Link>
      </p>
      {revs.length === 0 ? (
        <div className="notice notice-info"><p>No revisions yet. A revision is saved every time this {type} is saved.</p></div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "260px minmax(0,1fr)", gap: 20 }}>
          <div className="postbox" style={{ alignSelf: "start" }}>
            <div className="postbox-header"><h2>Revisions ({revs.length})</h2></div>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, maxHeight: 520, overflow: "auto" }}>
              {revs.map((r) => (
                <li key={r.id} style={{ borderBottom: "1px solid #f0f0f1" }}>
                  <Link
                    href={`?revision=${r.id}`}
                    style={{ display: "block", padding: "8px 12px", background: r.id === selectedId ? "#f0f6fc" : undefined, fontWeight: r.id === selectedId ? 600 : 400 }}
                  >
                    {r.autosave ? "Autosave · " : ""}
                    {wpDate(r.createdAt)}
                    <br />
                    <span style={{ color: "#646970", fontWeight: 400 }}>{r.author ?? "—"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div style={{ minWidth: 0 }}>
            {selected && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <p style={{ margin: 0 }}>
                    Comparing the <strong>current {type}</strong> (left) with{" "}
                    <strong>{selected.autosave ? "the autosave" : "the revision"} from {wpDate(selected.createdAt)}</strong> (right).
                  </p>
                  <form action={restoreRevision}>
                    <input type="hidden" name="revision" value={selected.id} />
                    <button className="button-primary">Restore This {selected.autosave ? "Autosave" : "Revision"}</button>
                  </form>
                </div>
                <h3>Title</h3>
                <DiffTable from={post.title} to={selected.title} />
                <h3>Content</h3>
                <DiffTable from={post.content} to={selected.content} />
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
