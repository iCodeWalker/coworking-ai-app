export function projectRoomId(name: string, suffix: string) {
  const slug = name.trim().normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-");
  const base = Array.from(slug).slice(0, 80).join("").replace(/^-|-$/g, "");
  return `${base || "project"}-${suffix}`;
}

export function workspacePath(projectId: string) {
  return `/editor/${encodeURIComponent(projectId)}`;
}
