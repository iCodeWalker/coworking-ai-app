import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { EditorShell } from "@/components/editor/editor-shell";

async function ProtectedEditor() {
  await auth.protect();
  return <EditorShell />;
}

export default function EditorPage() {
  return (
    <Suspense fallback={null}>
      <ProtectedEditor />
    </Suspense>
  );
}
