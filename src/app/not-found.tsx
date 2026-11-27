import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-serif text-3xl font-bold">That page flew the coop</h1>
      <p className="mt-3 text-muted">We couldn&apos;t find what you were looking for.</p>
      <Link href="/blog" className="mt-6 inline-block rounded-full bg-brand-green px-6 py-3 font-semibold text-white">
        Browse all guides
      </Link>
    </div>
  );
}
