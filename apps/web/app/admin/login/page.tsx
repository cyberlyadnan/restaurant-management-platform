"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PasswordInput } from "@/components/auth/password-input";
import { Field } from "@/components/kit/form";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePlatformLogin } from "@/hooks/use-platform";

export default function PlatformLoginPage() {
  const router = useRouter();
  const login = usePlatformLogin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[radial-gradient(900px_420px_at_50%_0%,color-mix(in_oklab,var(--sidebar-primary)_16%,transparent),transparent),linear-gradient(180deg,var(--sidebar)_0%,var(--sidebar-deep)_100%)] px-5 py-10">
      <Logo tone="light" />
      <form onSubmit={(e) => { e.preventDefault(); login.mutate({ email, password }, { onSuccess: () => router.push("/admin/dashboard") }); }} className="mt-8 w-full max-w-sm space-y-5 rounded-2xl bg-card p-7 shadow-2xl ring-1 ring-white/10">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Super admin</h1>
        <Field label="Email">{(id) => <Input id={id} type="email" required autoFocus autoComplete="username" className="h-11" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
        <Field label="Password">{(id) => <PasswordInput id={id} required autoComplete="current-password" className="h-11" value={password} onChange={(e) => setPassword(e.target.value)} />}</Field>
        {login.error && <p role="alert" className="text-sm text-destructive">{login.error.message}</p>}
        <Button type="submit" size="lg" className="h-11 w-full" disabled={login.isPending}>{login.isPending ? "Signing in…" : "Sign in"}</Button>
      </form>
    </main>
  );
}
