/**
 * Rank Math-style SEO analysis for a post.
 *
 * Pure functions with no server or browser dependencies, so the same scoring
 * runs live in the editor, on save (the stored `seo_score`) and in the seed
 * script. The checks and weights follow the ones Rank Math shows in its
 * "Basic SEO", "Additional", "Title Readability" and "Content Readability"
 * groups. They add up to 100.
 */

export type CheckStatus = "good" | "ok" | "bad";

export type SeoGroup = "Basic SEO" | "Additional" | "Title Readability" | "Content Readability";

export type SeoCheck = {
  id: string;
  group: SeoGroup;
  status: CheckStatus;
  message: string;
  weight: number;
  earned: number;
};

export type SeoInput = {
  title: string;
  seoTitle?: string;
  metaDescription?: string;
  excerpt?: string;
  slug: string;
  /** Markdown body. */
  content: string;
  /** Comma-separated. The first one is the primary focus keyword. */
  focusKeyword: string;
  coverImage?: string | null;
  coverImageAlt?: string;
  /** Host of the public site, e.g. "cluckfarming.com". Links to it count as internal. */
  siteHost?: string;
  /** Primary focus keywords already used by other posts (any case). */
  usedKeywords?: string[];
};

export type SeoResult = {
  score: number;
  checks: SeoCheck[];
  primaryKeyword: string;
  secondaryKeywords: { keyword: string; count: number; inHeading: boolean }[];
  stats: {
    words: number;
    keywordCount: number;
    density: number;
    internalLinks: number;
    externalLinks: number;
    images: number;
    headings: number;
    longestParagraph: number;
  };
  effectiveTitle: string;
  effectiveDescription: string;
};

/* ---------- word lists (kept short and original; extend as needed) ---------- */

const POWER_WORDS = [
  "ultimate", "essential", "proven", "complete", "easy", "simple", "quick", "fast",
  "best", "expert", "secret", "secrets", "powerful", "surprising", "amazing", "free",
  "guide", "step-by-step", "practical", "smart", "healthy", "healthier", "happy",
  "happier", "beginner", "beginners", "must-know", "top", "perfect", "foolproof",
  "effortless", "instant", "real", "honest", "definitive", "insider", "remarkable",
  "stunning", "budget", "cheap", "affordable", "save", "boost", "transform",
  "strong", "stronger", "safe", "safer", "friendly", "friendliest", "gentle",
  "reliable", "tested", "trusted", "hardy", "productive", "profitable", "fun",
  "beautiful", "rare", "unusual", "unique", "clever", "genius", "mistakes",
  "avoid", "warning", "truth", "facts", "everything", "today", "now", "new",
];

const POSITIVE_WORDS = [
  "best", "easy", "healthy", "healthier", "happy", "happier", "great", "good",
  "better", "love", "friendly", "friendliest", "calm", "gentle", "safe", "strong",
  "productive", "beautiful", "perfect", "amazing", "top", "success", "successful",
  "thrive", "thriving", "win", "winning", "fun", "fresh", "simple", "proven",
  "reliable", "hardy", "profitable", "smart", "ideal", "favorite", "favourite",
  "delicious", "comfortable", "clean", "bright", "glowing", "rich", "free",
];

const NEGATIVE_WORDS = [
  "avoid", "mistake", "mistakes", "bad", "worst", "danger", "dangerous", "deadly",
  "warning", "problem", "problems", "sick", "disease", "stop", "never", "fail",
  "failure", "risk", "risky", "toxic", "cruel", "stress", "stressed", "harm",
  "kill", "killer", "predator", "predators", "lose", "loss", "wrong", "myth", "myths",
];

/* ---------- markdown helpers ---------- */

const IMAGE_RE = /!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"([^"]*)")?\s*\)/g;
const LINK_RE = /(^|[^!])\[([^\]]+)\]\(\s*<?([^)\s>]+)>?(?:\s+"([^"]*)")?\s*\)/g;

function stripCode(md: string) {
  return md.replace(/```[\s\S]*?```/g, " ").replace(/`[^`]*`/g, " ");
}

export function markdownToText(md: string) {
  return stripCode(md)
    .replace(IMAGE_RE, " ")
    .replace(LINK_RE, "$1$2")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*\|?\s*:?-{3,}.*$/gm, " ")
    .replace(/[|*_~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function countWords(text: string) {
  return (text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []).length;
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function phraseRe(keyword: string, flags = "giu") {
  const words = keyword.trim().split(/\s+/).filter(Boolean).map(escapeRe);
  return new RegExp(`(?<![\\p{L}\\p{N}])${words.join("[\\s-]+")}(?![\\p{L}\\p{N}])`, flags);
}

export function containsKeyword(text: string, keyword: string) {
  if (!keyword.trim()) return false;
  return phraseRe(keyword, "iu").test(text);
}

export function countKeyword(text: string, keyword: string) {
  if (!keyword.trim()) return 0;
  return (text.match(phraseRe(keyword)) ?? []).length;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function parseKeywords(focusKeyword: string) {
  const seen = new Set<string>();
  return focusKeyword
    .split(",")
    .map((k) => k.trim().replace(/\s+/g, " "))
    .filter((k) => {
      const key = k.toLowerCase();
      if (!k || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function headings(md: string) {
  return [...stripCode(md).matchAll(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/gm)].map((m) => ({
    level: m[1].length,
    text: markdownToText(m[2]),
  }));
}

function paragraphs(md: string) {
  return stripCode(md)
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter((b) => b && !/^(#|[-*+]\s|\d+\.\s|\||>|!\[)/.test(b))
    .map((b) => countWords(markdownToText(b)));
}

function links(md: string, siteHost?: string) {
  const out: { href: string; internal: boolean; nofollow: boolean }[] = [];
  for (const m of stripCode(md).matchAll(LINK_RE)) {
    const href = m[3];
    const title = (m[4] ?? "").toLowerCase();
    if (href.startsWith("#") || href.startsWith("mailto:")) continue;
    const isAbsolute = /^https?:\/\//i.test(href);
    let internal = !isAbsolute && !href.startsWith("//");
    if (isAbsolute && siteHost) {
      try {
        const host = new URL(href).hostname.replace(/^www\./, "");
        internal = host === siteHost.replace(/^www\./, "");
      } catch {
        internal = false;
      }
    }
    out.push({ href, internal, nofollow: /\b(nofollow|sponsored|ugc)\b/.test(title) });
  }
  return out;
}

/* ---------- the analysis ---------- */

export function analyzeSeo(input: SeoInput): SeoResult {
  const keywords = parseKeywords(input.focusKeyword);
  const kw = keywords[0] ?? "";
  const hasKw = Boolean(kw);
  const effectiveTitle = (input.seoTitle?.trim() || input.title).trim();
  const effectiveDescription = (input.metaDescription?.trim() || input.excerpt?.trim() || "").trim();

  const text = markdownToText(input.content);
  const words = countWords(text);
  const allWords = text.split(/\s+/);
  const openingWords = Math.max(30, Math.ceil(words * 0.1));
  const opening = allWords.slice(0, openingWords).join(" ");
  const hs = headings(input.content);
  const subheadings = hs.filter((h) => h.level >= 2);
  const imgs = [...stripCode(input.content).matchAll(IMAGE_RE)].map((m) => ({ alt: m[1], src: m[2] }));
  const allAlts = [...imgs.map((i) => i.alt), input.coverImage ? input.coverImageAlt ?? "" : ""];
  const mediaCount = imgs.length + (input.coverImage ? 1 : 0);
  const lnks = links(input.content, input.siteHost);
  const internal = lnks.filter((l) => l.internal).length;
  const externals = lnks.filter((l) => !l.internal);
  const paras = paragraphs(input.content);
  const longestParagraph = paras.length ? Math.max(...paras) : 0;
  const keywordCount = countKeyword(text, kw);
  const density = words ? Math.round((keywordCount / words) * 10000) / 100 : 0;
  const slugKw = slugify(kw);
  const titleWords = effectiveTitle.toLowerCase().match(/[\p{L}\p{N}'’-]+/gu) ?? [];

  const checks: SeoCheck[] = [];
  const add = (
    id: string,
    group: SeoGroup,
    weight: number,
    earned: number,
    good: string,
    bad: string,
    ok?: string,
  ) => {
    const status: CheckStatus = earned >= weight ? "good" : earned > 0 ? "ok" : "bad";
    checks.push({
      id,
      group,
      weight,
      earned,
      status,
      message: status === "good" ? good : status === "ok" ? ok ?? bad : bad,
    });
  };
  const noKw = "Set a Focus Keyword for this content.";

  /* Basic SEO: 42 */
  add("kw-title", "Basic SEO", 10, hasKw && containsKeyword(effectiveTitle, kw) ? 10 : 0,
    "Hurray! You're using the Focus Keyword in the SEO Title.",
    hasKw ? "Add the Focus Keyword to the SEO title." : noKw);
  add("kw-description", "Basic SEO", 6, hasKw && containsKeyword(effectiveDescription, kw) ? 6 : 0,
    "Focus Keyword used inside SEO Meta Description.",
    hasKw ? "Add the Focus Keyword to your SEO Meta Description." : noKw);
  add("kw-url", "Basic SEO", 6, hasKw && slugKw && input.slug.includes(slugKw) ? 6 : 0,
    "Focus Keyword used in the URL.",
    hasKw ? "Use the Focus Keyword in the URL (slug)." : noKw);
  add("kw-opening", "Basic SEO", 6, hasKw && containsKeyword(opening, kw) ? 6 : 0,
    "Focus Keyword appears in the first 10% of the content.",
    hasKw ? "Use the Focus Keyword near the beginning of your content." : noKw);
  add("kw-content", "Basic SEO", 6, hasKw && keywordCount > 0 ? 6 : 0,
    "Focus Keyword found in the content.",
    hasKw ? "Focus Keyword doesn't appear in the content." : noKw);
  const lengthPts = words >= 2500 ? 8 : words >= 2000 ? 7 : words >= 1500 ? 6 : words >= 1000 ? 5 : words >= 600 ? 3 : 0;
  add("content-length", "Basic SEO", 8, lengthPts,
    `Content is ${words} words long. Good job!`,
    `Content is ${words} words long. Consider using at least 600 words.`,
    `Content is ${words} words long. Longer, in-depth content (1,500+ words) tends to rank better.`);

  /* Additional: 35 */
  add("kw-subheading", "Additional", 5, hasKw && subheadings.some((h) => containsKeyword(h.text, kw)) ? 5 : 0,
    "Focus Keyword found in the subheading(s).",
    hasKw ? "Use the Focus Keyword in at least one subheading (H2, H3…)." : noKw);
  add("kw-image-alt", "Additional", 4, hasKw && allAlts.some((a) => containsKeyword(a, kw)) ? 4 : 0,
    "Focus Keyword found in image alt attribute(s).",
    hasKw ? "Add an image with your Focus Keyword as alt text." : noKw);
  const densityPts = !hasKw ? 0 : density >= 1 && density <= 2.5 ? 6 : density >= 0.5 && density <= 3 ? 3 : 0;
  add("kw-density", "Additional", 6, densityPts,
    `Keyword Density is ${density}%, the Focus Keyword appears ${keywordCount} times.`,
    hasKw
      ? density > 3
        ? `Keyword Density is ${density}%, which is too high. Use the Focus Keyword less often.`
        : `Keyword Density is ${density}%. Aim for around 1% (about ${Math.ceil(words / 100)} uses).`
      : noKw,
    `Keyword Density is ${density}% (${keywordCount} uses). Aim for 1–2.5%.`);
  const urlLength = input.slug.length;
  add("url-length", "Additional", 3, urlLength > 0 && urlLength <= 75 ? 3 : 0,
    `URL is ${urlLength} characters long. Kudos!`,
    `URL is ${urlLength} characters long. Keep it under 75 characters.`);
  add("external-links", "Additional", 4, externals.length > 0 ? 4 : 0,
    "You're linking to external resources.",
    "Link out to external resources (studies, extension services, manufacturers).");
  add("external-dofollow", "Additional", 3, externals.some((l) => !l.nofollow) ? 3 : 0,
    "At least one external link with DoFollow found in your content.",
    "Add at least one external link without nofollow.");
  add("internal-links", "Additional", 5, internal > 0 ? 5 : 0,
    `You are linking to other resources on your website (${internal}).`,
    "Add internal links to other posts or pages on your website.");
  const used = (input.usedKeywords ?? []).map((k) => k.trim().toLowerCase());
  add("kw-unique", "Additional", 5, hasKw && !used.includes(kw.toLowerCase()) ? 5 : 0,
    "You haven't used this Focus Keyword before.",
    hasKw ? "You've already used this Focus Keyword on another post." : noKw);

  /* Title Readability: 11 */
  const titlePos = hasKw ? effectiveTitle.toLowerCase().indexOf(kw.toLowerCase()) : -1;
  add("title-kw-start", "Title Readability", 4,
    hasKw && titlePos >= 0 && titlePos <= effectiveTitle.length / 2 ? 4 : 0,
    "Focus Keyword used at the beginning of SEO title.",
    hasKw ? "Use the Focus Keyword near the beginning of the SEO title." : noKw);
  add("title-sentiment", "Title Readability", 2,
    titleWords.some((w) => POSITIVE_WORDS.includes(w) || NEGATIVE_WORDS.includes(w)) ? 2 : 0,
    "Your title has a positive or a negative sentiment.",
    "Your title doesn't contain a positive or a negative sentiment word.");
  add("title-power-word", "Title Readability", 2, titleWords.some((w) => POWER_WORDS.includes(w)) ? 2 : 0,
    "Your title contains a power word.",
    "Your title doesn't contain a power word. Add at least one.");
  add("title-number", "Title Readability", 3, /\d/.test(effectiveTitle) ? 3 : 0,
    "You are using a number in your SEO title.",
    "Your SEO title doesn't contain a number.");

  /* Content Readability: 12 */
  add("toc", "Content Readability", 3, subheadings.length >= 3 ? 3 : 0,
    "A Table of Contents is generated from your subheadings.",
    "Use at least 3 subheadings so a Table of Contents can be shown.");
  add("short-paragraphs", "Content Readability", 4, paras.length && longestParagraph <= 120 ? 4 : 0,
    "You are using short paragraphs.",
    `At least one paragraph is long (${longestParagraph} words). Keep paragraphs under 120 words.`);
  add("media", "Content Readability", 5, mediaCount >= 2 ? 5 : mediaCount === 1 ? 3 : 0,
    `Your content contains images and/or video(s) (${mediaCount}).`,
    "Add a featured image and images to your content.",
    "Add more images or videos to your content.");

  const score = Math.round(checks.reduce((s, c) => s + c.earned, 0));

  return {
    score,
    checks,
    primaryKeyword: kw,
    secondaryKeywords: keywords.slice(1).map((k) => ({
      keyword: k,
      count: countKeyword(text, k),
      inHeading: subheadings.some((h) => containsKeyword(h.text, k)),
    })),
    stats: {
      words,
      keywordCount,
      density,
      internalLinks: internal,
      externalLinks: externals.length,
      images: mediaCount,
      headings: subheadings.length,
      longestParagraph,
    },
    effectiveTitle,
    effectiveDescription,
  };
}

export function scoreBand(score: number): "good" | "ok" | "bad" {
  return score >= 80 ? "good" : score >= 50 ? "ok" : "bad";
}
