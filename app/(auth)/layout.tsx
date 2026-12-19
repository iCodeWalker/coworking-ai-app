import { FileText, Share2, Sparkles, Workflow } from "lucide-react";
import { Suspense, type ReactNode } from "react";

const features = [
  {
    icon: Sparkles,
    title: "AI architecture generation",
    description: "Turn a plain-language prompt into a diagram of connected services.",
  },
  {
    icon: Share2,
    title: "Real-time collaboration",
    description: "See live cursors and edit the same diagram with your team.",
  },
  {
    icon: FileText,
    title: "Technical specs",
    description: "Generate a Markdown spec from your latest design.",
  },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-dvh w-full bg-base lg:grid-cols-2">
      <section className="hidden border-r border-surface-border bg-surface lg:flex">
        <div className="flex w-full flex-col bg-brand/5 px-[5vw] py-10">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <span className="grid size-7 place-items-center rounded-lg bg-brand">
              <Workflow className="size-4 text-primary-foreground" aria-hidden />
            </span>
            Collab AI
          </div>
          <div className="my-auto max-w-lg pt-10">
            <h1 className="max-w-xs text-3xl leading-tight font-semibold tracking-tight">
              Design systems at the speed of thought.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-copy-secondary">
              Describe your architecture. Collab AI maps it onto a shared canvas
              your whole team can refine in real time.
            </p>
            <ul className="mt-10 space-y-6">
              {features.map(({ icon: Icon, title, description }) => (
                <li key={title} className="flex gap-4">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-brand/20 bg-accent-dim text-brand">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div>
                    <h2 className="font-medium">{title}</h2>
                    <p className="mt-1 text-sm leading-relaxed text-copy-secondary">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <div className="grid place-items-center px-3 py-6">
        <Suspense fallback={null}>{children}</Suspense>
      </div>
    </main>
  );
}
