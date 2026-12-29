"use client";

import { FEATURE_CATALOG } from "@nodedr-restaurant/types";
import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthFrame } from "@/components/auth/auth-frame";
import { MenuPreview } from "@/components/auth/menu-preview";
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
  const [step, setStep] = useState<1 | 2>(1);
  const [picked, setPicked] = useState<string | null>(null);
  const [form, setForm] = useState({ restaurantName: "", ownerName: "", email: "", phone: "", password: "" });
  const plan = plans?.find((p) => p.slug === (picked ?? wanted)) ?? plans?.find((p) => p.isPopular) ?? plans?.[0];
  const at = plans && plan ? plans.indexOf(plan) : 0;
  const before = new Set(at > 0 ? plans![at - 1].features : []);
  const highlights = plan ? FEATURE_CATALOG.filter((f) => plan.features.includes(f.key) && !before.has(f.key)).slice(0, 7) : [];
  const text = (key: keyof typeof form) => ({ value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }), className: "h-14 rounded-2xl px-4 text-base md:text-base" });

  return (
    <AuthFrame
      title={step === 1 ? "Open your restaurant" : `Almost there, ${form.ownerName.trim().split(" ")[0]}`}
      text={step === 2 ? `This is how you will sign in to ${form.restaurantName}.` : plan ? `Free for ${plan.trialDays} days. No card needed.` : "No card needed."}
      footer={<>Already with us? <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">Sign in</Link></>}
      side={step === 1 ? <MenuPreview name={form.restaurantName} /> : plan && (
        <div className="w-full max-w-md">
          <p className="font-heading text-5xl font-semibold tracking-[-0.03em] text-white">{plan.name}</p>
          <p className="mt-3 text-lg leading-relaxed">{plan.description}</p>
          <ul className="mt-8 divide-y divide-white/20 border-y border-white/20">{highlights.map((f) => <li key={f.key} className="flex gap-3 py-3"><Check className="mt-0.5 size-4 shrink-0 text-sidebar-primary" /><span><span className="font-medium text-white">{f.label}</span><span className="block text-sm">{f.description}</span></span></li>)}</ul>
          <p className="mt-6">After the trial, {money(plan.monthlyPrice)} a month, or {money(plan.yearlyPrice)} a year.</p>
        </div>
      )}
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (step === 1) setStep(2);
          else if (plan) signUp.mutate({ ...form, branchName: "Main Branch", phone: form.phone || undefined, planSlug: plan.slug }, { onSuccess: () => router.push("/dashboard") });
        }}
      >
        <div role="progressbar" aria-label="Sign up" aria-valuemin={1} aria-valuemax={2} aria-valuenow={step} className="flex gap-1.5">
          {[1, 2].map((n) => <span key={n} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-300", n <= step ? "bg-primary" : "bg-secondary")} />)}
        </div>
        {step === 1 ? (
          <>
            <Field label="What is your restaurant called?">{(id) => <Input key="name" id={id} required minLength={2} autoFocus autoComplete="organization" placeholder="Saffron Table" {...text("restaurantName")} className="h-14 rounded-2xl px-4 text-lg font-medium md:text-lg" />}</Field>
            <Field label="Your name">{(id) => <Input id={id} required minLength={2} autoComplete="name" {...text("ownerName")} />}</Field>
            <Field label="Mobile number (optional)">{(id) => <Input id={id} type="tel" inputMode="tel" autoComplete="tel" {...text("phone")} />}</Field>
            <Button type="submit" size="lg" className="h-14 w-full">Next</Button>
          </>
        ) : (
          <>
            <Field label="Email">{(id) => <Input key="email" id={id} type="email" required autoFocus autoComplete="email" {...text("email")} />}</Field>
            <Field label="Password" hint="At least 8 characters">{(id) => <PasswordInput id={id} required minLength={8} autoComplete="new-password" {...text("password")} />}</Field>
            <fieldset>
              <legend className="text-sm font-medium">Plan to try</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {plans?.map((p) => (
                  <label key={p.id} className={cn("cursor-pointer rounded-xl border px-3.5 py-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring", p === plan ? "border-primary bg-accent text-accent-foreground" : "hover:border-foreground/30")}>
                    <input type="radio" name="plan" className="sr-only" checked={p === plan} onChange={() => setPicked(p.slug)} />
                    <span className="block font-medium">{p.name}</span>
                    <span className="block text-sm text-muted-foreground">{money(p.monthlyPrice)} a month</span>
                  </label>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{plan && `Free for ${plan.trialDays} days, then you decide.`}</p>
            </fieldset>
            {signUp.error && <p role="alert" className="text-sm text-destructive">{signUp.error.message}</p>}
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="lg" className="h-14 w-14 shrink-0 px-0" aria-label="Back" onClick={() => setStep(1)}><ArrowLeft /></Button>
              <Button type="submit" size="lg" className="h-14 flex-1" disabled={signUp.isPending || !plan}>{signUp.isPending ? "Setting up…" : "Start my free trial"}</Button>
            </div>
          </>
        )}
      </form>
    </AuthFrame>
  );
}
