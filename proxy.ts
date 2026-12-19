import { clerkMiddleware } from "@clerk/nextjs/server";
import { signInUrl, signUpUrl } from "@/lib/auth-paths";

export default clerkMiddleware(
  async (auth, request) => {
    const { pathname } = request.nextUrl;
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
