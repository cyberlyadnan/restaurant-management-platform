"use client";

import type { SessionUser } from "@nodedr-restaurant/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthFrame } from "@/components/auth/auth-frame";
import { PasswordInput } from "@/components/auth/password-input";
import { Field } from "@/components/kit/form";
import { SampleBill } from "@/components/kit/sample-bill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";

/** First run on a client's own server. The API refuses it once an owner exists. */
export default function SetupPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setup = useMutation({
    mutationFn: (dto: Record<string, FormDataEntryValue>) => api.post<{ user: SessionUser }>("/auth/register", dto),
    onSuccess: (data) => {
      queryClient.setQueryData(["auth", "me"], data);
      router.push("/dashboard");
    },
  });
  const field = "h-11 bg-card";
  return (
    <AuthFrame
      title="Set up your restaurant"
      text="This creates the owner's login. You can add outlets and staff later."
      side={<div className="w-72 rotate-2 shadow-2xl"><SampleBill /></div>}
      footer={<>Already done? <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">Sign in</Link></>}
    >
      <form onSubmit={(e) => { e.preventDefault(); setup.mutate(Object.fromEntries(new FormData(e.currentTarget))); }} className="space-y-5">
        <Field label="Restaurant name">{(id) => <Input id={id} name="restaurantName" required minLength={2} className={field} />}</Field>
        <Field label="Outlet name">{(id) => <Input id={id} name="branchName" required minLength={2} defaultValue="Main Branch" className={field} />}</Field>
        <Field label="Your name">{(id) => <Input id={id} name="ownerName" required minLength={2} autoComplete="name" className={field} />}</Field>
        <Field label="Email">{(id) => <Input id={id} name="email" type="email" required autoComplete="email" className={field} />}</Field>
        <Field label="Password" hint="At least 8 characters">{(id) => <PasswordInput id={id} name="password" required minLength={8} autoComplete="new-password" className={field} />}</Field>
        {setup.error && <p role="alert" className="text-sm text-destructive">{setup.error.message}</p>}
        <Button type="submit" size="lg" className="h-11 w-full" disabled={setup.isPending}>{setup.isPending ? "Setting up…" : "Open the restaurant"}</Button>
      </form>
    </AuthFrame>
  );
}
