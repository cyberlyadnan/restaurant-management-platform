"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginDto } from "@nodedr-restaurant/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { AuthFrame } from "@/components/auth/auth-frame";
import { PasswordInput } from "@/components/auth/password-input";
import { Field } from "@/components/kit/form";
import { SampleBill } from "@/components/marketing/bill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLogin } from "@/hooks/use-auth";
import { SHOW_DEMO } from "@/lib/demo";

const DEMO = [["Owner", "owner"], ["Manager", "manager"], ["Cashier", "cashier"], ["Waiter", "waiter"], ["Chef", "chef"], ["Rider", "rider"]];

export default function LoginPage() {
  const router = useRouter();
  const login = useLogin();
  const { register, handleSubmit, formState: { errors } } = useForm<LoginDto>({ resolver: zodResolver(loginSchema) });
  const signIn = (dto: LoginDto) => login.mutate(dto, { onSuccess: () => router.push("/dashboard") });

  return (
    <AuthFrame
      title="Good to see you"
      text="Sign in to open your restaurant."
      side={<div className="w-72 rotate-2 shadow-2xl"><SampleBill /></div>}
      footer={<>New here? <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">Start a free trial</Link></>}
    >
      <form onSubmit={handleSubmit(signIn)} className="space-y-5" noValidate>
        <Field label="Email" error={errors.email && "Enter the email you signed up with"}>{(id) => <Input id={id} type="email" autoComplete="username" autoFocus className="h-11 bg-card" {...register("email")} />}</Field>
        <Field label="Password" error={errors.password && "Enter your password"} hint="Forgot it? Ask your owner or manager to set a new one.">{(id) => <PasswordInput id={id} autoComplete="current-password" className="h-11 bg-card" {...register("password")} />}</Field>
        {login.error && <p role="alert" className="text-sm text-destructive">{login.error.message}</p>}
        <Button type="submit" size="lg" className="h-11 w-full" disabled={login.isPending}>{login.isPending ? "Signing in…" : "Sign in"}</Button>
      </form>
      {SHOW_DEMO && (
        <div className="mt-8 border-t pt-6">
          <p className="text-sm text-muted-foreground">Look around the sample restaurant as</p>
          <div className="mt-3 flex flex-wrap gap-2">{DEMO.map(([label, name]) => <Button key={name} type="button" variant="outline" size="sm" disabled={login.isPending} onClick={() => signIn({ email: `${name}@demo.local`, password: "Password123!" })}>{label}</Button>)}</div>
        </div>
      )}
    </AuthFrame>
  );
}
