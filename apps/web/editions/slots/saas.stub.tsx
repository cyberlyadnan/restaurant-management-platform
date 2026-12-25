/* eslint-disable @typescript-eslint/no-unused-vars */
import type { LoginDto } from "@nodedr-restaurant/types";
import Link from "next/link";

export const AnnouncementBar = () => null;
export const SubscriptionBanner = () => null;

export const DemoLogins = (_props: { busy: boolean; onPick: (dto: LoginDto) => void }) => null;

export function SignUpPrompt() {
  return <>First time on this server? <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">Set up the restaurant</Link></>;
}
