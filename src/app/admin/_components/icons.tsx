/** Small original icon set for the dashboard menu (20×20, single path). */
const P: Record<string, string> = {
  dashboard: "M3 11a7 7 0 1 1 14 0h-2a5 5 0 0 0-10 0H3zm6.3-.7 3.2-3.8 1 .8-3.1 3.9A1.5 1.5 0 1 1 9.3 10.3zM2 13h16v2H2z",
  posts: "M4 2h9l4 4v12H4V2zm8 1.5V7h3.5L12 3.5zM6 9v1.5h8V9H6zm0 3v1.5h8V12H6zm0 3v1.5h5V15H6z",
  media: "M2 4h16v12H2V4zm2 2v7.5l3.5-4 3 3.2 2-2L16 13.5V6H4zm10 1.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z",
  pages: "M5 1h7l4 4v11H5V1zm6 1.5V6h3.5L11 2.5zM3 4h1v13h10v1H3V4z",
  products: "M3 3h6l8 8-6 6-8-8V3zm3.2 1.8a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z",
  appearance: "M14.5 2.5c1.4 0 2.5 1 2.5 2.4 0 1.8-3.6 5.4-6 7.6l-1.9-1.9c2.2-2.4 4-8.1 5.4-8.1zM7.6 12.2l1.7 1.7c.2 2.2-1.5 4.1-5.8 3.6 1.4-.9 1.2-2.5 1.6-3.6.5-1.3 1.4-1.8 2.5-1.7z",
  users: "M10 3a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm-6.5 14c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5H3.5z",
  tools: "M15.7 2.6 13 5.3l1.7 1.7 2.7-2.7c.8 1.9.4 4.1-1.1 5.6-1.4 1.4-3.4 1.8-5.2 1.2l-5.9 5.9a1.8 1.8 0 0 1-2.5-2.5l5.9-5.9c-.6-1.8-.2-3.8 1.2-5.2 1.5-1.5 3.7-1.9 5.6-1.1z",
  settings: "M8.6 1.5h2.8l.4 2.3 1.4.6 1.9-1.4 2 2-1.4 1.9.6 1.4 2.3.4v2.8l-2.3.4-.6 1.4 1.4 1.9-2 2-1.9-1.4-1.4.6-.4 2.3H8.6l-.4-2.3-1.4-.6-1.9 1.4-2-2 1.4-1.9-.6-1.4-2.3-.4V8.6l2.3-.4.6-1.4-1.4-1.9 2-2 1.9 1.4 1.4-.6.4-2.3zM10 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  seo: "M2 17V9h3v8H2zm5 0V5h3v12H7zm5 0v-6h3v6h-3zM14 4.5a2.5 2.5 0 1 1 3.9 2.1L19 8l-1 1-1.4-1.3A2.5 2.5 0 0 1 14 4.5z",
  collapse: "M10 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm1.5 4L7.5 10l4 4V6z",
  home: "M10 2 1.5 9.5H4V17h4.5v-5h3v5H16V9.5h2.5L10 2z",
  plus: "M9 3h2v6h6v2h-6v6H9v-6H3V9h6V3z",
  menu: "M2 4h16v2.2H2V4zm0 4.9h16v2.2H2V8.9zm0 4.9h16V16H2v-2.2z",
  calendar: "M5 1h2v2h6V1h2v2h3v15H2V3h3V1zm-1 6v9h12V7H4z",
  eye: "M10 4.5c4 0 7 3.1 8.3 5.5C17 12.4 14 15.5 10 15.5S3 12.4 1.7 10C3 7.6 6 4.5 10 4.5zm0 2.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  pin: "M7 2h6v2l-1 1v5l3 3v1H5v-1l3-3V5L7 4V2zm2.3 13h1.4L10 19l-.7-4z",
  revisions: "M10 2a8 8 0 1 1-7.7 10h2.1A6 6 0 1 0 6 5.6L8 7.5H2V1.6l2.4 2.4A8 8 0 0 1 10 2zm-.8 3.5h1.6v4.2l3 1.8-.8 1.4-3.8-2.2V5.5z",
};

export function Icon({ name, className }: { name: keyof typeof P | string; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className={className}>
      <path d={P[name] ?? P.posts} />
    </svg>
  );
}
