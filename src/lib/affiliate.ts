/** Design options for an affiliate product box. Stored as JSON on the product. */
export type AffiliateDesign = {
  layout: "horizontal" | "vertical" | "compact";
  imageSize: "small" | "medium" | "large";
  accent: string;
  background: string;
  border: string;
  radius: number;
  buttonStyle: "solid" | "outline";
  showRating: boolean;
  showPrice: boolean;
  showProsCons: boolean;
  showBadge: boolean;
  shadow: boolean;
};

export const DEFAULT_DESIGN: AffiliateDesign = {
  layout: "horizontal",
  imageSize: "medium",
  accent: "#f67b00",
  background: "#ffffff",
  border: "#e5e7eb",
  radius: 14,
  buttonStyle: "solid",
  showRating: true,
  showPrice: true,
  showProsCons: true,
  showBadge: true,
  shadow: true,
};

export function parseDesign(json: string | null | undefined, overrides?: Partial<AffiliateDesign>): AffiliateDesign {
  let stored: Partial<AffiliateDesign> = {};
  try {
    stored = JSON.parse(json || "{}");
  } catch {
    stored = {};
  }
  return { ...DEFAULT_DESIGN, ...stored, ...(overrides ?? {}) };
}

/** What the product box needs; safe to pass to client components. */
export type ProductView = {
  id: number;
  name: string;
  url: string;
  image: string;
  imageAlt: string;
  description: string;
  price: string;
  rating: number;
  badge: string;
  buttonText: string;
  pros: string;
  cons: string;
  design: string;
};

/** Only http(s) links may be used as affiliate URLs. */
export function safeUrl(url: string) {
  return /^https?:\/\//i.test(url) || url.startsWith("/") ? url : "#";
}

export function productIdsIn(markdown: string): number[] {
  return [...markdown.matchAll(/::product\{[^}]*\bid\s*=\s*"?(\d+)"?/g)].map((m) => Number(m[1]));
}
