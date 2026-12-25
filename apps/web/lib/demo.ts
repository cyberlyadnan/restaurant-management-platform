/** Sample logins from the seed. Off in production unless the site is a demo. */
export const SHOW_DEMO = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_DEMO === "1";
