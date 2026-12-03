"use client";

import { useActionState } from "react";
import { AlertTriangle, LockKeyhole, LogIn } from "lucide-react";
import { signIn, type SignInState } from "./actions";

const field =
  "mt-2 h-11 w-full rounded-xl bg-white px-3.5 text-sm font-semibold text-ink ring-1 ring-line outline-none transition placeholder:font-normal placeholder:text-muted/60 focus:ring-2 focus:ring-royal/50";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, {});

  return (
    <div className="mx-auto w-full max-w-md px-4 py-16 sm:py-24">
      <div className="rounded-3xl bg-white p-7 shadow-lift ring-1 ring-line sm:p-8">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-royal-soft text-royal">
          <LockKeyhole className="size-5" />
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-ink">Sign in</h1>
        <p className="mt-1 text-sm text-muted">Use your TEG CRM username and password. The calculators are for CRM administrators.</p>

        <form action={action} className="mt-6 space-y-4">
          <input type="hidden" name="next" value={next} />
          <label className="block">
            <span className="text-sm font-semibold text-ink">Username</span>
            <input name="username" autoComplete="username" required autoFocus defaultValue={state.username} className={field} />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-ink">Password</span>
            <input name="password" type="password" autoComplete="current-password" required className={field} />
          </label>

          {state.error && (
            <p role="alert" className="flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700 ring-1 ring-rose-200">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-royal text-sm font-bold text-white transition hover:bg-brand disabled:opacity-60"
          >
            <LogIn className="size-4" /> {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="mt-5 text-xs leading-relaxed text-muted">Forgotten your password or locked out? Reset it in the TEG CRM, or ask a CRM administrator.</p>
      </div>
    </div>
  );
}
