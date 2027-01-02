// A Thought longer than FOLD_OVER lines starts out showing only its first
// paragraphs. The cut always falls between paragraphs, never inside one,
// and since at most KEEP lines stay in view, unfolding always brings back
// more than a line or two.
const PER_LINE = 38; // full-width characters in one line of a Thought
const FOLD_OVER = 8;
const KEEP = 6;

function lines(paragraph: string): number {
  let width = 0;
  for (const ch of paragraph) width += ch.charCodeAt(0) < 0x2000 ? 0.5 : 1;
  return Math.ceil(width / PER_LINE);
}

/** How many paragraphs stay in view, or null if the entry isn't folded.
    0 means even the first is too long on its own, so that one is cut. */
export function foldAfter(body: string): number | null {
  // entries with pictures are left alone
  if (/<|!\[/.test(body)) return null;
  const heights = body.trim().split(/\n\s*\n/).map(lines);
  if (heights.reduce((sum, h) => sum + h, 0) <= FOLD_OVER) return null;
  let keep = 0;
  let shown = 0;
  while (shown + heights[keep] <= KEEP) shown += heights[keep++];
  return keep;
}
