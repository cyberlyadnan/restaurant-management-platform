"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginDto } from "@nodedr-restaurant/types";
import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { AuthFrame } from "@/components/auth/auth-frame";
import { PasswordInput } from "@/components/auth/password-input";
import { Field } from "@/components/kit/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DemoLogins, SignUpPrompt } from "@/editions/slots/saas";
import { useLogin } from "@/hooks/use-auth";

export default function LoginPage() {
  const router = useRouter();
  const login = useLogin();
  const { register, handleSubmit, formState: { errors } } = useForm<LoginDto>({ resolver: zodResolver(loginSchema) });
  const field = "h-14 rounded-2xl px-4 text-base md:text-base";
  const signIn = (dto: LoginDto) => login.mutate(dto, { onSuccess: () => router.push("/dashboard") });

  return (
    <AuthFrame
      title="Good to see you"
      text="Sign in and open the kitchen."
      footer={<SignUpPrompt />}
    >
      <form onSubmit={handleSubmit(signIn)} className="space-y-5" noValidate>
        <Field label="Email" error={errors.email && "Enter the email you signed up with"}>{(id) => <Input id={id} type="email" autoComplete="username" autoFocus placeholder="you@restaurant.com" className={field} {...register("email")} />}</Field>
        <Field label="Password" error={errors.password && "Enter your password"} hint="Forgot it? Ask your owner or manager to set a new one.">{(id) => <PasswordInput id={id} autoComplete="current-password" className={field} {...register("password")} />}</Field>
        {login.error && <p role="alert" className="text-sm text-destructive">{login.error.message}</p>}
        <Button type="submit" size="lg" className="group h-14 w-full rounded-2xl text-base" disabled={login.isPending}>{login.isPending ? "Signing in…" : <>Sign in <ArrowRight className="size-5 transition-transform group-hover:translate-x-1 motion-reduce:transform-none" /></>}</Button>
      </form>
      <DemoLogins busy={login.isPending} onPick={signIn} />
    </AuthFrame>
  );
}
