// Extra controls in the top bar, by plan. Rewritten by scripts/build-edition.mjs.
import type { SessionUser } from "@nodedr-restaurant/types";
import type { ComponentType } from "react";
import { ServiceRequests } from "@/components/qr/service-requests";

export const headerExtras: ComponentType<{ user?: SessionUser }>[] = [ServiceRequests];
