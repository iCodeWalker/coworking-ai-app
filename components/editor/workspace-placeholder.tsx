import { Compass } from "lucide-react";
import styles from "./editor.module.css";

export function WorkspacePlaceholder() {
  return (
    <section
      aria-labelledby="canvas-heading"
      className={`${styles.canvas} flex h-full overflow-y-auto px-6 py-8 text-center`}
    >
      <div className={`${styles.canvasIntro} m-auto flex flex-col items-center text-sm`}>
        <div className="grid size-16 place-items-center rounded-3xl border border-surface-border-subtle bg-elevated">
          <Compass className="size-8 text-brand" aria-hidden />
        </div>
        <p className="mt-5 text-xs font-medium tracking-widest text-copy-muted uppercase">
          Workspace shell
        </p>
        <h2 id="canvas-heading" className={`${styles.canvasHeading} mt-3 leading-snug font-medium`}>
          Canvas and collaboration tooling land here next.
        </h2>
        <p className="mt-3 text-sm leading-6 text-copy-muted">
          This room will bring together a shared architecture canvas, AI workflows,
          and real-time presence. For now, you can switch projects and see who has
          access to each workspace.
        </p>
      </div>
    </section>
  );
}
