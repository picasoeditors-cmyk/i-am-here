export const cn = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(" ");

/** Random id for records created in the browser (event handlers only). */
export const createId = (prefix: string) => {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}_${hex}`;
};

const DAY = 86_400_000;

export const addDays = (iso: string, days: number) =>
  new Date(Date.parse(iso) + days * DAY).toISOString();

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export const relativeTime = (iso: string, now: number) => {
  const diff = now - Date.parse(iso);
  const future = diff < 0;
  const abs = Math.abs(diff);
  const minutes = Math.round(abs / 60_000);
  const hours = Math.round(abs / 3_600_000);
  const days = Math.round(abs / DAY);
  const label =
    minutes < 1
      ? "just now"
      : minutes < 60
        ? `${minutes} min`
        : hours < 24
          ? `${hours} h`
          : days < 30
            ? `${days} day${days === 1 ? "" : "s"}`
            : formatDate(iso);
  if (label === "just now" || label.includes(" 20")) return label;
  return future ? `in ${label}` : `${label} ago`;
};

export const pluralise = (count: number, word: string, plural = `${word}s`) =>
  `${count} ${count === 1 ? word : plural}`;

export const truncate = (text: string, max: number) =>
  text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;

/**
 * The site may be served from a sub-path (GitHub Pages serves it at /<repo>/).
 * Next.js prefixes <Link> and router paths itself; files in /public and plain
 * <a> links need this prefix added by hand.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const withBase = (path: string) => `${BASE_PATH}${path}`;

/** Contributor links carry the token in the query, so the page can be a static file. */
export const contributePath = (token: string) => withBase(`/contribute/?t=${encodeURIComponent(token)}`);
