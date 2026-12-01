import type { Metadata } from "next";
import { Suspense } from "react";
import { BlogHeader, BlogIndex, BlogIndexSkeleton } from "@/components/blog/blog-index";

export const metadata: Metadata = {
  title: "All guides",
  description: "Every CluckFarming guide on chicken breeds, feed, coops and flock care, newest first.",
};

export default function BlogPage() {
  return (
    <>
      <BlogHeader
        eyebrow="The CluckFarming guides"
        title="Everything you need to raise a happy, healthy flock."
        intro="Hands-on advice on breeds, feed, coops and flock care, from your first chicks to a working poultry farm."
      />
      <Suspense fallback={<BlogIndexSkeleton />}>
        <BlogIndex />
      </Suspense>
    </>
  );
}
