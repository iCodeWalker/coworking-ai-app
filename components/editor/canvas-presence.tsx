import { useAuth } from "@clerk/nextjs";
import { shallow, useOther, useOthersMapped } from "@liveblocks/react";
import { Panel, useViewport } from "@xyflow/react";
import { LoaderCircle, MousePointer2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import styles from "./editor.module.css";

const avatarLimit = 5;
const avatarClass = "relative grid size-8 place-items-center overflow-hidden rounded-full bg-subtle text-xs font-medium text-copy-primary ring-2 ring-surface";

function Avatar({ name, avatar }: Liveblocks["UserMeta"]["info"]) {
  const [failed, setFailed] = useState(false);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("");

  return (
    <span role="img" aria-label={name} className={avatarClass}>
      {avatar && !failed ? (
        <Image
          src={avatar}
          alt=""
          fill
          unoptimized
          draggable={false}
          className="object-cover"
          onError={() => setFailed(true)}
        />
      ) : initials.toUpperCase()}
    </span>
  );
}

function CollaboratorCursor({ connectionId }: { connectionId: number }) {
  const { x, y, zoom } = useViewport();
  const { info, presence } = useOther(connectionId, (other) => other);
  const { cursor, thinking } = presence;
  if (!cursor) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-0 top-0 z-5 select-none"
      style={{
        transform: `translate(${x + cursor.x * zoom}px, ${y + cursor.y * zoom}px)`,
        color: info.color,
      }}
    >
      <MousePointer2 className="size-5 fill-current drop-shadow-sm" />
      <span
        className="-mt-1 ml-4 inline-flex max-w-44 items-center gap-1.5 rounded-xl px-2 py-1 text-xs font-medium"
        style={{ backgroundColor: info.color, color: "var(--bg-base)" }}
      >
        {thinking && <LoaderCircle className="size-3 shrink-0 motion-safe:animate-spin" aria-hidden />}
        <span className="truncate">{info.name}</span>
      </span>
    </div>
  );
}

export function CanvasPresence() {
  const { userId } = useAuth();
  const participants = useOthersMapped(({ id, info }) => ({ id, info }), shallow);
  const collaborators = participants.filter(([, user]) => userId && user.id !== userId);
  if (!collaborators.length) return null;

  const overflow = collaborators.length - avatarLimit;

  return (
    <>
      <Panel position="top-right" className={styles.participants}>
        <div className="flex -space-x-2 rounded-full border border-surface-border bg-surface p-2 shadow-lg">
          {collaborators.slice(0, avatarLimit).map(([connectionId, { info }]) => (
            <Avatar key={connectionId} {...info} />
          ))}
          {overflow > 0 && <span className={avatarClass}>+{overflow}</span>}
        </div>
      </Panel>
      {collaborators.map(([connectionId]) => (
        <CollaboratorCursor key={connectionId} connectionId={connectionId} />
      ))}
    </>
  );
}
