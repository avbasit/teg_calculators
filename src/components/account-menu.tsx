import { LogOut, UserRound } from "lucide-react";
import { signOut } from "@/app/login/actions";
import { currentSession } from "@/lib/auth/session";

/** Signed-in user and sign-out, in the header. Reads the session, so it renders behind a Suspense boundary. */
export async function AccountMenu() {
  const session = await currentSession();
  if (!session) return null;
  return (
    <form action={signOut} className="flex items-center gap-1">
      <span className="hidden items-center gap-1.5 px-2 text-sm font-semibold text-ink/80 sm:flex">
        <UserRound className="size-4 text-royal" /> {session.name}
      </span>
      <button
        type="submit"
        className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-muted transition-colors hover:bg-canvas hover:text-royal"
      >
        <LogOut className="size-4" /> Sign out
      </button>
    </form>
  );
}
