import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { EditorDialogContent } from "./editor-dialog-content";
import type { useProjectActions } from "@/hooks/use-project-actions";

const titles = {
  create: "Create Project",
  rename: "Rename Project",
  delete: "Delete Project",
};

export function ProjectDialog({
  dialog, name, setName, roomId, isLoading, error, close, submit,
}: ReturnType<typeof useProjectActions>) {
  if (!dialog) return null;

  const deleting = dialog.type === "delete";
  const title = titles[dialog.type];
  const description = dialog.type === "create"
    ? "Choose a name for your architecture workspace."
    : deleting
      ? `Delete “${dialog.project.name}”? This action cannot be undone.`
      : `Enter a new name for “${dialog.project.name}”.`;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <EditorDialogContent
        title={title}
        description={<span className="wrap-anywhere">{description}</span>}
        actions={
          <>
            <Button variant="outline" onClick={close} disabled={isLoading}>Cancel</Button>
            <Button
              type="submit"
              form="project-form"
              variant={deleting ? "destructive" : "default"}
              disabled={isLoading || (!deleting && !name.trim())}
            >
              {isLoading ? "Working…" : title}
            </Button>
          </>
        }
      >
        <form
          id="project-form"
          className={deleting ? "hidden" : "grid gap-2 text-sm"}
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          {!deleting && (
            <>
              <label htmlFor="project-name">Project name</label>
              <Input
                id="project-name"
                autoFocus
                required
                disabled={isLoading}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              {dialog.type === "create" && (
                <p className="wrap-anywhere text-copy-muted">
                  Room ID: <output className="font-mono text-copy-secondary">{roomId || "—"}</output>
                </p>
              )}
            </>
          )}
        </form>
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
      </EditorDialogContent>
    </Dialog>
  );
}
