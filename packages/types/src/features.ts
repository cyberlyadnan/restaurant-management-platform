// Single source of truth for what each plan unlocks. The backend guard
// (@RequireFeature), the web feature gate, the pricing page, the super-admin
// plan editor and the edition builder (scripts/build-edition.mjs) all read
// this catalog — add a feature here first, then list its files in
// editions/manifest.json.

export const PLAN_TIERS = ["starter", "professional", "premium", "enterprise"] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export const PLAN_TIER_LABELS: Record<PlanTier, string> = {
  starter: "Starter",
  professional: "Professional",
  premium: "Premium",
  enterprise: "Enterprise",
};

export const FEATURE_CATALOG = [
  // Starter — everything needed to run one outlet
  { key: "pos", label: "Point of sale", group: "Front of house", tier: "starter", description: "Touch billing, split payments, tips and refunds" },
  { key: "tables", label: "Tables & floor plan", group: "Front of house", tier: "starter", description: "Live floor map with move and merge" },
  { key: "menu", label: "Menu & modifiers", group: "Front of house", tier: "starter", description: "Categories, add-ons, combos and photos" },
  { key: "kds", label: "Kitchen display", group: "Kitchen", tier: "starter", description: "Live tickets routed by station" },
  { key: "receipt_print", label: "Browser bill printing", group: "Front of house", tier: "starter", description: "80mm bills and KOTs from any computer" },
  { key: "cash_drawer", label: "Shifts & cash drawer", group: "Front of house", tier: "starter", description: "Opening float, X and Z reports" },
  { key: "digital_menu", label: "QR digital menu", group: "Guest experience", tier: "starter", description: "Guests scan and browse the menu" },
  { key: "reports", label: "Sales & GST reports", group: "Insights", tier: "starter", description: "Sales, items, payments and tax with CSV export" },

  // Professional — grow repeat business and control stock
  { key: "qr_ordering", label: "QR ordering & call waiter", group: "Guest experience", tier: "professional", description: "Order, track, call staff and ask for the bill from the table" },
  { key: "qr_studio", label: "QR & pamphlet studio", group: "Guest experience", tier: "professional", description: "Print-ready table tents, stickers and pamphlets" },
  { key: "digital_bill", label: "Digital bills on WhatsApp", group: "Guest experience", tier: "professional", description: "Share a paperless bill with a UPI QR" },
  { key: "printing", label: "Thermal printer hub", group: "Front of house", tier: "professional", description: "LAN, USB and on-site agent printing with auto KOT" },
  { key: "inventory", label: "Inventory & suppliers", group: "Back office", tier: "professional", description: "Stock, batches, purchase orders and waste" },
  { key: "recipes", label: "Recipes & food cost", group: "Back office", tier: "professional", description: "Automatic stock deduction and dish costing" },
  { key: "crm", label: "Guest profiles", group: "Growth", tier: "professional", description: "Visit history, preferences and spend" },
  { key: "loyalty", label: "Loyalty points", group: "Growth", tier: "professional", description: "Earn and redeem at checkout" },
  { key: "gift_cards", label: "Gift cards", group: "Growth", tier: "professional", description: "Issue and redeem stored value" },
  { key: "offers", label: "Offers & happy hours", group: "Growth", tier: "professional", description: "Coupon codes with day and time rules" },
  { key: "reservations", label: "Reservations", group: "Front of house", tier: "professional", description: "Bookings with table assignment" },
  { key: "waitlist", label: "Waitlist", group: "Front of house", tier: "professional", description: "Quoted waits and seat-when-ready" },
  { key: "captain", label: "Captain app", group: "Front of house", tier: "professional", description: "Waiters take orders at the table and see what is ready, on their own phone" },
  { key: "tax_filing", label: "GST return & Tally export", group: "Back office", tier: "professional", description: "The month's GST figures by rate, B2B bills and daily vouchers for Tally" },
  { key: "expenses", label: "Expenses & profit view", group: "Back office", tier: "professional", description: "Track spend and see monthly profit" },

  // Premium — decisions backed by the restaurant's own data
  { key: "analytics", label: "Business insights", group: "Insights", tier: "premium", description: "Period comparisons, trends and rush-hour heatmap" },
  { key: "menu_engineering", label: "Menu engineering", group: "Insights", tier: "premium", description: "Which dishes to push, reprice, rework or drop" },
  { key: "forecast", label: "Demand forecast & prep list", group: "Insights", tier: "premium", description: "Next seven days of covers, dishes and ingredients" },
  { key: "leak_guard", label: "Leak Guard", group: "Insights", tier: "premium", description: "Spots unusual discounts, cancellations, refunds and cash gaps" },
  { key: "feedback", label: "Guest feedback", group: "Growth", tier: "premium", description: "Ratings after the bill, with service recovery" },
  { key: "engagement", label: "Win-back campaigns", group: "Growth", tier: "premium", description: "Finds slipping regulars and drafts the WhatsApp message" },
  { key: "delivery", label: "Delivery desk", group: "Front of house", tier: "premium", description: "One board for direct and aggregator orders, with riders" },
  { key: "order_display", label: "Order-ready screen", group: "Guest experience", tier: "premium", description: "Pickup token board for any TV" },
  { key: "storefront", label: "Own website with direct orders", group: "Guest experience", tier: "premium", description: "Your menu, pickup, delivery and table booking on your own page, with no commission" },
  { key: "kiosk", label: "Self-order kiosk", group: "Guest experience", tier: "premium", description: "Turns any tablet into an ordering counter with token numbers" },
  { key: "memberships", label: "Paid memberships", group: "Growth", tier: "premium", description: "Sell a yearly card that takes a set percentage off every bill" },
  { key: "events", label: "Banquets & catering", group: "Growth", tier: "premium", description: "Enquiry, quotation, online acceptance, advance and balance in one place" },
  { key: "house_accounts", label: "House accounts (khata)", group: "Back office", tier: "premium", description: "Companies and regulars eat now and pay monthly, with limits and statements" },
  { key: "stock_count", label: "Stock count & missing stock", group: "Back office", tier: "premium", description: "Count the shelf and see what sales and waste cannot explain, in rupees" },
  { key: "roster", label: "Duty roster & pay sheet", group: "Back office", tier: "premium", description: "Plan the week, compare it with clock-ins and get the pay sheet" },
  { key: "food_safety", label: "Food safety checklists", group: "Kitchen", tier: "premium", description: "Fridge temperatures and hygiene rounds, with alerts and a printable log" },
  { key: "attendance", label: "Attendance & labour cost", group: "Back office", tier: "premium", description: "PIN clock-in and hours against sales" },

  // Enterprise — many outlets, one standard
  { key: "multi_branch", label: "Multi-outlet command centre", group: "Enterprise", tier: "enterprise", description: "Compare every outlet side by side" },
  { key: "stock_transfer", label: "Central kitchen & transfers", group: "Enterprise", tier: "enterprise", description: "Outlets ask, the central kitchen sends, and short deliveries show up" },
  { key: "central_menu", label: "Central menu", group: "Enterprise", tier: "enterprise", description: "Send dishes and prices from one outlet to all the others" },
  { key: "procurement", label: "Procurement approvals", group: "Enterprise", tier: "enterprise", description: "Purchase requests, quotations and vendor invoices" },
  { key: "custom_roles", label: "Custom roles", group: "Enterprise", tier: "enterprise", description: "Build roles permission by permission" },
  { key: "audit_log", label: "Audit log", group: "Enterprise", tier: "enterprise", description: "Who changed what, and when" },
  { key: "api_access", label: "API & AI assistant access", group: "Enterprise", tier: "enterprise", description: "REST keys and an MCP endpoint" },
] as const satisfies readonly {
  key: string;
  label: string;
  group: string;
  tier: PlanTier;
  description: string;
}[];

export type FeatureKey = (typeof FEATURE_CATALOG)[number]["key"];
export type FeatureDefinition = (typeof FEATURE_CATALOG)[number];

export function tierIncludes(tier: PlanTier, required: PlanTier): boolean {
  return PLAN_TIERS.indexOf(tier) >= PLAN_TIERS.indexOf(required);
}

export function featuresForTier(tier: PlanTier): FeatureKey[] {
  return FEATURE_CATALOG.filter((f) => tierIncludes(tier, f.tier)).map((f) => f.key);
}

export function getFeature(key: string): FeatureDefinition | undefined {
  return FEATURE_CATALOG.find((f) => f.key === key);
}

/** What the signed-in restaurant can use right now (GET /entitlements). */
export interface EntitlementsDto {
  edition: PlanTier;
  selfHosted: boolean;
  planName: string;
  planSlug: string;
  features: string[];
}
