// The hosted service around the product: trials, renewals and news. A client's
// own copy gets saas.stub.tsx in this file's place.
import Link from "next/link";

export { DemoLogins } from "@/components/auth/demo-logins";
export { AnnouncementBar } from "@/components/layout/announcement-bar";
export { SubscriptionBanner } from "@/components/layout/subscription-banner";

export function SignUpPrompt() {
  return <>New here? <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">Start a free trial</Link></>;
}
