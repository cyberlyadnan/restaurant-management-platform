"use client";

import { FEATURE_CATALOG } from "@nodedr-restaurant/types";
import { Check } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthFrame } from "@/components/auth/auth-frame";
import { PasswordInput } from "@/components/auth/password-input";
import { Field } from "@/components/kit/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePublicPlans, usePublicRegister } from "@/hooks/use-public-plans";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function RegisterPage() {
  return <Suspense><RegisterForm /></Suspense>;
}

function RegisterForm() {
  const router = useRouter();
  const wanted = useSearchParams().get("plan");
  const { data: plans } = usePublicPlans();
  const signUp = usePublicRegister();
  const [picked, setPicked] = useState<string | null>(null);
  const [form, setForm] = useState({ restaurantName: "", ownerName: "", email: "", phone: "", password: "" });
  const plan = plans?.find((p) => p.slug === (picked ?? wanted)) ?? plans?.find((p) => p.isPopular) ?? plans?.[0];
  const at = plans && plan ? plans.indexOf(plan) : 0;
  const before = new Set(at > 0 ? plans![at - 1].features : []);
  const highlights = plan ? FEATURE_CATALOG.filter((f) => plan.features.includes(f.key) && !before.has(f.key)).slice(0, 7) : [];
  const text = (key: keyof typeof form) => ({ value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }), className: "h-11 bg-card" });

  return (
    <AuthFrame
      title="Open your restaurant"
      text={plan ? `Free for ${plan.trialDays} days. No card needed.` : "No card needed."}
      footer={<>Already with us? <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">Sign in</Link></>}
      side={plan && (
        <div className="w-full max-w-md">
          <p className="font-heading text-5xl font-semibold tracking-[-0.03em] text-sidebar-accent-foreground">{plan.name}</p>
          <p className="mt-3 text-lg leading-relaxed">{plan.description}</p>
          <ul className="mt-8 divide-y divide-sidebar-border border-y border-sidebar-border">{highlights.map((f) => <li key={f.key} className="flex gap-3 py-3"><Check className="mt-0.5 size-4 shrink-0 text-sidebar-primary" /><span><span className="font-medium text-sidebar-accent-foreground">{f.label}</span><span className="block text-sm">{f.description}</span></span></li>)}</ul>
          <p className="mt-6">After the trial, {money(plan.monthlyPrice)} a month, or {money(plan.yearlyPrice)} a year.</p>
        </div>
      )}
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (plan) signUp.mutate({ ...form, branchName: "Main Branch", phone: form.phone || undefined, planSlug: plan.slug }, { onSuccess: () => router.push("/dashboard") });
        }}
      >
        <fieldset>
          <legend className="text-sm font-medium">Plan to try</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {plans?.map((p) => (
              <label key={p.id} className={cn("cursor-pointer rounded-lg bg-card px-2 py-2.5 text-center text-sm font-medium ring-1 has-focus-visible:ring-2 has-focus-visible:ring-ring", p === plan ? "bg-accent text-accent-foreground ring-primary" : "ring-border hover:ring-foreground/40")}>
                <input type="radio" name="plan" className="sr-only" checked={p === plan} onChange={() => setPicked(p.slug)} />{p.name}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Restaurant name">{(id) => <Input id={id} required minLength={2} autoComplete="organization" {...text("restaurantName")} />}</Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Your name">{(id) => <Input id={id} required minLength={2} autoComplete="name" {...text("ownerName")} />}</Field>
          <Field label="Mobile, if you like">{(id) => <Input id={id} type="tel" autoComplete="tel" {...text("phone")} />}</Field>
        </div>
        <Field label="Email">{(id) => <Input id={id} type="email" required autoComplete="email" {...text("email")} />}</Field>
        <Field label="Password" hint="At least 8 characters">{(id) => <PasswordInput id={id} required minLength={8} autoComplete="new-password" {...text("password")} />}</Field>
        {signUp.error && <p role="alert" className="text-sm text-destructive">{signUp.error.message}</p>}
        <Button type="submit" size="lg" className="h-11 w-full" disabled={signUp.isPending || !plan}>{signUp.isPending ? "Setting up…" : "Start my free trial"}</Button>
      </form>
    </AuthFrame>
  );
}
