import { Check, Link2, Share2, UserMinus, UserPlus } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useProjectSharing } from "@/hooks/use-project-sharing";
import type { ProjectSummary } from "@/lib/projects";

export function ShareDialog({ project }: { project: ProjectSummary }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-2 text-xs dark:bg-base"
          aria-label="Share project"
        >
          <Share2 className="size-3.5" aria-hidden />
          <span className="hidden sm:inline">Share</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-cols-1 overflow-y-auto border-surface-border bg-elevated text-copy-primary">
        <DialogHeader className="pr-6">
          <DialogTitle>Share project</DialogTitle>
          <DialogDescription className="wrap-anywhere text-copy-secondary">
            {project.name}
          </DialogDescription>
        </DialogHeader>
        <ProjectAccess key={project.id} projectId={project.id} />
      </DialogContent>
    </Dialog>
  );
}

function ProjectAccess({ projectId }: { projectId: string }) {
  const { sharing, email, setEmail, pending, error, copied, copyLink, invite, remove } =
    useProjectSharing(projectId);

  if (!sharing) {
    return error
      ? <p role="alert" className="text-sm text-error">{error}</p>
      : <p role="status" className="text-sm text-copy-muted">Loading collaborators…</p>;
  }

  return (
    <>
      {sharing.isOwner && (
        <form
          className="grid gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void invite();
          }}
        >
          <label className="text-sm font-medium" htmlFor="collaborator-email">Invite by email</label>
          <div className="flex gap-2">
            <Input
              id="collaborator-email"
              type="email"
              placeholder="name@example.com"
              required
              maxLength={254}
              disabled={pending}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <Button type="submit" disabled={pending || !email.trim()}>
              <UserPlus className="size-4" aria-hidden />
              Invite
            </Button>
          </div>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <section aria-labelledby="collaborator-heading" aria-busy={pending}>
        <h3 id="collaborator-heading" className="mb-2 text-sm font-medium">
          Collaborators <span className="ml-1 text-copy-muted">{sharing.collaborators.length}</span>
        </h3>
        {sharing.collaborators.length === 0 ? (
          <p className="py-2 text-sm text-copy-muted">No collaborators yet.</p>
        ) : (
          <ul className="max-h-60 divide-y divide-surface-border overflow-y-auto">
            {sharing.collaborators.map((person) => (
              <li key={person.email} className="flex items-center gap-3 py-2">
                {person.imageUrl && (
                  <Image
                    src={person.imageUrl}
                    alt=""
                    width={32}
                    height={32}
                    unoptimized
                    className="size-8 shrink-0 rounded-full object-cover"
                  />
                )}
                <div className="min-w-0 flex-1 text-sm">
                  {person.name && <p className="truncate font-medium">{person.name}</p>}
                  <p className="wrap-anywhere text-copy-secondary">{person.email}</p>
                </div>
                {sharing.isOwner && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${person.email}`}
                    title="Remove collaborator"
                    className="text-copy-muted hover:text-error"
                    disabled={pending}
                    onClick={() => remove(person.email)}
                  >
                    <UserMinus className="size-4" aria-hidden />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      {sharing.isOwner ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-border pt-4">
          <p className="flex-1 text-xs text-copy-secondary">Only people with access can open this link.</p>
          <Button variant="outline" onClick={copyLink} disabled={copied} aria-live="polite">
            {copied ? <Check className="size-4 text-success" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
            {copied ? "Copied!" : "Copy link"}
          </Button>
        </div>
      ) : (
        <p className="border-t border-surface-border pt-4 text-sm text-copy-muted">
          Only the project owner can manage access.
        </p>
      )}
    </>
  );
}
