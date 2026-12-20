import { clerkMiddleware } from "@clerk/nextjs/server";
import { signInUrl, signUpUrl } from "@/lib/auth-paths";

export default clerkMiddleware(
  async (auth, request) => {
    const { pathname } = request.nextUrl;
    if (
      pathname === "/api/liveblocks-auth" ||
      pathname === "/api/projects" ||
      pathname.startsWith("/api/projects/")
    ) {
      const { isAuthenticated } = await auth();
      if (!isAuthenticated) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      return;
    }

    const isPublic = [signInUrl, signUpUrl].some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    );

    if (!isPublic) {
      await auth.protect();
    }
  },
  { signInUrl, signUpUrl },
);

export const config = {
  matcher: ["/((?!_next/static/|_next/image|favicon.ico$).*)"],
};
