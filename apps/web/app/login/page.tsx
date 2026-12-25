"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginDto } from "@nodedr-restaurant/types";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { AuthFrame } from "@/components/auth/auth-frame";
import { PasswordInput } from "@/components/auth/password-input";
import { Field } from "@/components/kit/form";
import { SampleBill } from "@/components/kit/sample-bill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DemoLogins, SignUpPrompt } from "@/editions/slots/saas";
import { useLogin } from "@/hooks/use-auth";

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
      footer={<SignUpPrompt />}
    >
      <form onSubmit={handleSubmit(signIn)} className="space-y-5" noValidate>
        <Field label="Email" error={errors.email && "Enter the email you signed up with"}>{(id) => <Input id={id} type="email" autoComplete="username" autoFocus className="h-11 bg-card" {...register("email")} />}</Field>
        <Field label="Password" error={errors.password && "Enter your password"} hint="Forgot it? Ask your owner or manager to set a new one.">{(id) => <PasswordInput id={id} autoComplete="current-password" className="h-11 bg-card" {...register("password")} />}</Field>
        {login.error && <p role="alert" className="text-sm text-destructive">{login.error.message}</p>}
        <Button type="submit" size="lg" className="h-11 w-full" disabled={login.isPending}>{login.isPending ? "Signing in…" : "Sign in"}</Button>
      </form>
      <DemoLogins busy={login.isPending} onPick={signIn} />
    </AuthFrame>
  );
}
