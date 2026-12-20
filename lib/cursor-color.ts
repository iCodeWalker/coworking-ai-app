const cursorColors = [
  "var(--accent-primary)",
  "var(--accent-ai-text)",
  "var(--state-success)",
  "var(--state-warning)",
  "var(--state-error)",
] as const;

export function getCursorColor(userId: string) {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (Math.imul(31, hash) + userId.charCodeAt(i)) >>> 0;
  }
  return cursorColors[hash % cursorColors.length];
}
