import { Suspense } from "react";
import type { Metadata } from "next";
import { safeNextPath } from "@/lib/auth/config";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

/** ?next=/calculators/… returns the user there after signing in. */
async function WithNext({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  return <LoginForm next={safeNextPath((await searchParams).next)} />;
}

export default function Page(props: PageProps<"/login">) {
  return (
    <Suspense fallback={<LoginForm next="/" />}>
      <WithNext searchParams={props.searchParams} />
    </Suspense>
  );
}
