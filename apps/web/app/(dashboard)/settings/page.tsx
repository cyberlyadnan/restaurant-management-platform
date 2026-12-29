"use client";

import type { BranchSettingsDto, RestaurantSettingsDto } from "@nodedr-restaurant/types";
import { useState } from "react";
import { toast } from "sonner";
import { Field } from "@/components/kit/form";
import { Async, Panel } from "@/components/kit/page";
import { ThemeCustomizer } from "@/components/kit/theme-customizer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBranch } from "@/hooks/use-branch";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useSettings, useUpdateBranchSettings, useUpdateRestaurantSettings, type BranchSettings, type RestaurantSettings } from "@/hooks/use-settings";

const saved = { onSuccess: () => toast.success("Saved"), onError: (error: Error) => toast.error(error.message) };

export default function SettingsPage() {
  const { branchId } = useBranch();
  const query = useSettings(branchId);
  const saveTheme = useUpdateRestaurantSettings(branchId);
  return (
    <Async query={query}>
      {({ restaurant, branch }) => (
        <div key={branch.id} className="grid items-start gap-5 xl:grid-cols-2">
          <ThemeCustomizer
            className="xl:col-span-2"
            title="Look and colours"
            description="Every screen your team opens follows this, and so does the menu your guests scan."
            initialTheme={{
              mode: restaurant.themeMode,
              color: restaurant.themeColor,
              customColor: restaurant.themeCustomColor,
              sidebarStyle: restaurant.themeSidebarStyle,
            }}
            saving={saveTheme.isPending}
            onSave={(dto) => saveTheme.mutate(dto, saved)}
          />
          <BranchForm branch={branch} branchId={branchId} />
          <RestaurantForm restaurant={restaurant} branchId={branchId} />
        </div>
      )}
    </Async>
  );
}

function BranchForm({ branch, branchId }: { branch: BranchSettings; branchId: string | null }) {
  const save = useUpdateBranchSettings(branchId);
  const [form, setForm] = useState<Required<BranchSettingsDto>>({
    name: branch.name,
    address: branch.address ?? "",
    phone: branch.phone ?? "",
    gstNumber: branch.gstNumber ?? "",
    upiVpa: branch.upiVpa ?? "",
    googleReviewUrl: branch.googleReviewUrl ?? "",
    receiptFooter: branch.receiptFooter ?? "",
  });
  const text = (key: keyof typeof form) => ({ value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }) });
  return (
    <Panel title="This outlet" description="Printed on every bill from here.">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(form, saved); }}>
        <Field label="Outlet name">{(id) => <Input id={id} required {...text("name")} />}</Field>
        <Field label="Address">{(id) => <Input id={id} {...text("address")} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone">{(id) => <Input id={id} type="tel" {...text("phone")} />}</Field>
          <Field label="GSTIN">{(id) => <Input id={id} className="uppercase" maxLength={15} {...text("gstNumber")} />}</Field>
        </div>
        <Field label="UPI ID" hint="Puts a scan-to-pay code with the exact amount on every bill.">{(id) => <Input id={id} placeholder="yourname@bank" autoCapitalize="none" {...text("upiVpa")} />}</Field>
        <Field label="Google review link" hint="Shown on the digital bill after a guest leaves feedback.">{(id) => <Input id={id} type="url" placeholder="https://g.page/r/…" {...text("googleReviewUrl")} />}</Field>
        <Field label="Last line on the bill">{(id) => <Input id={id} maxLength={160} placeholder="Thank you! See you again soon." {...text("receiptFooter")} />}</Field>
        <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save outlet"}</Button>
      </form>
    </Panel>
  );
}

function RestaurantForm({ restaurant, branchId }: { restaurant: RestaurantSettings; branchId: string | null }) {
  const save = useUpdateRestaurantSettings(branchId);
  const { has } = useEntitlements();
  const [form, setForm] = useState({
    name: restaurant.name,
    legalName: restaurant.legalName ?? "",
    currency: restaurant.currency,
    timezone: restaurant.timezone,
    loyaltyEarnPerCurrency: String(restaurant.loyaltyEarnPerCurrency),
    loyaltyPointValue: String(Number(restaurant.loyaltyPointValue)),
  });
  const text = (key: keyof typeof form) => ({ value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }) });
  return (
    <Panel title="Restaurant" description="Shared by all your outlets.">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const dto: RestaurantSettingsDto = { ...form, currency: form.currency.toUpperCase(), loyaltyEarnPerCurrency: Number(form.loyaltyEarnPerCurrency), loyaltyPointValue: Number(form.loyaltyPointValue) };
          save.mutate(dto, saved);
        }}
      >
        <Field label="Name guests know">{(id) => <Input id={id} required {...text("name")} />}</Field>
        <Field label="Legal name">{(id) => <Input id={id} {...text("legalName")} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Currency">{(id) => <Input id={id} required maxLength={3} className="uppercase" {...text("currency")} />}</Field>
          <Field label="Time zone" hint="Decides when a day starts in reports.">{(id) => <Input id={id} required {...text("timezone")} />}</Field>
        </div>
        {has("loyalty") && (
          <fieldset className="border-t pt-4">
            <legend className="sr-only">Loyalty points</legend>
            <p className="font-medium">Loyalty points</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              A guest who spends ₹1,000 earns {Math.floor(1000 / (Number(form.loyaltyEarnPerCurrency) || 1))} points, worth ₹{(Math.floor(1000 / (Number(form.loyaltyEarnPerCurrency) || 1)) * (Number(form.loyaltyPointValue) || 0)).toFixed(0)} off a later bill.
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Field label="Rupees spent per point">{(id) => <Input id={id} type="number" min="1" step="1" required {...text("loyaltyEarnPerCurrency")} />}</Field>
              <Field label="One point is worth, ₹">{(id) => <Input id={id} type="number" min="0" step="0.01" required {...text("loyaltyPointValue")} />}</Field>
            </div>
          </fieldset>
        )}
        <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save restaurant"}</Button>
      </form>
    </Panel>
  );
}
