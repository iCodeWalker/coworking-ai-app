import "server-only";
import { clerkClient } from "@clerk/nextjs/server";

export interface Collaborator {
  email: string;
  name?: string;
  imageUrl?: string;
}

export async function readCollaboratorEmail(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("email" in body) || typeof body.email !== "string") {
    return null;
  }
  const email = body.email.trim().toLowerCase();
  const valid = /^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/;
  return email.length <= 254 && !email.includes("\0") && valid.test(email) ? email : null;
}

export async function enrichCollaborators(rows: { email: string }[]): Promise<Collaborator[]> {
  if (!rows.length) return [];

  const profiles = new Map<string, Collaborator>();
  try {
    const clerk = await clerkClient();
    // Clerk accepts at most 100 email filters per request.
    for (let start = 0; start < rows.length; start += 100) {
      const emails = rows.slice(start, start + 100).map(({ email }) => email.toLowerCase());
      const { data } = await clerk.users.getUserList({ emailAddress: emails, limit: 100 });
      for (const user of data) {
        for (const address of user.emailAddresses) {
          const email = address.emailAddress.toLowerCase();
          if (!emails.includes(email)) continue;
          profiles.set(email, {
            email,
            name: user.fullName || user.username || undefined,
            imageUrl: user.imageUrl || undefined,
          });
        }
      }
    }
  } catch {
    // Access management must still work when Clerk profiles are unavailable.
    console.warn("Could not load collaborator profiles from Clerk.");
  }
  return rows.map(({ email }) => profiles.get(email.toLowerCase()) ?? { email });
}
