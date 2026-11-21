import { getCurrentUser } from "@/lib/auth";

// Reads the session cookie, so it must be rendered inside <Suspense>.
export default async function AuthButton() {
  const user = await getCurrentUser();
  return user ? (
    <a href="/dashboard" className="btn-ghost btn-sm">
      Dashboard
    </a>
  ) : (
    // Plain <a>: this is a route handler that redirects off-site.
    <a href="/api/auth/discord" className="btn-ghost btn-sm">
      Log in
    </a>
  );
}
