import "server-only";
import { Liveblocks } from "@liveblocks/node";

const globalForLiveblocks = globalThis as typeof globalThis & { liveblocks?: Liveblocks };

export function getLiveblocks() {
  const secret = process.env.LIVEBLOCKS_SECRET_KEY;
  if (!secret) return null;

  return globalForLiveblocks.liveblocks ??= new Liveblocks({ secret });
}
