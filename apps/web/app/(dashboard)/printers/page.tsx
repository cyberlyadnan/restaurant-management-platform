"use client";

import { BRAND } from "@/lib/brand";
import { Copy, MonitorSmartphone, Plus, Printer as PrinterIcon, RotateCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Field, NativeSelect, Segmented } from "@/components/kit/form";
import { Async, EmptyState, PageHeader, Panel, Pill, type Tone } from "@/components/kit/page";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { timeAgo } from "@/lib/format";
import { copyText } from "@/lib/copy";

type Connection = "NETWORK" | "USB" | "AGENT";
interface Printer { id: string; name: string; connection: Connection; host: string | null; port: number; paperWidth: 58 | 80; role: "RECEIPT" | "KOT" | "BOTH"; stationId: string | null; autoPrint: boolean; openDrawer: boolean; isActive: boolean }
interface Job { id: string; kind: string; title: string; status: string; error: string | null; createdAt: string; printer: { name: string } | null }
interface Agent { id: string; name: string; lastFour: string; lastSeenAt: string | null }
interface PrintingData { printers: Printer[]; jobs: Job[]; agents: Agent[]; directPrinting: boolean }

const ROLE = { RECEIPT: "Bills", KOT: "Kitchen tickets", BOTH: "Bills and kitchen tickets" };
const CONNECTION = { NETWORK: "LAN or Wi-Fi", USB: "USB on the server", AGENT: "Through the print agent" };
const JOB: Record<string, { label: string; tone: Tone }> = {
  DONE: { label: "Printed", tone: "good" },
  QUEUED: { label: "Waiting", tone: "info" },
  PRINTING: { label: "Printing", tone: "info" },
  FAILED: { label: "Failed", tone: "bad" },
};
const online = (agent: Agent) => !!agent.lastSeenAt && Date.now() - Date.parse(agent.lastSeenAt) < 30_000;

export default function PrintersPage() {
  return (
    <FeatureGate feature="printing">
      <Printers />
    </FeatureGate>
  );
}

function Printers() {
  const query = useBranchQuery<PrintingData>("printing", "/printing", { refetchInterval: 5_000 });
  const [editing, setEditing] = useState<Printer | "new" | null>(null);
  const [connecting, setConnecting] = useState(false);
  const test = useBranchMutation<string>((id) => ({ method: "post", path: `/printing/printers/${id}/test` }), { invalidates: ["printing"], success: "Test slip sent" });
  const retry = useBranchMutation<string>((id) => ({ method: "post", path: `/printing/jobs/${id}/retry` }), { invalidates: ["printing"] });
  const unlink = useBranchMutation<string>((id) => ({ method: "delete", path: `/printing/agents/${id}` }), { invalidates: ["printing"], success: "Computer removed" });

  return (
    <>
      <PageHeader title="Printers" description="Any 58 mm or 80 mm ESC/POS thermal printer. Kitchen tickets print the moment an order is sent.">
        <Button onClick={() => setEditing("new")}><Plus /> Add printer</Button>
      </PageHeader>
      <Async query={query} rows={6}>
        {(data) => (
          <div className="grid items-start gap-5 xl:grid-cols-[1fr_24rem]">
            <div className="space-y-5">
              {data.printers.length === 0 ? (
                <Panel>
                  <EmptyState icon={PrinterIcon} title="No printers yet" action={<Button onClick={() => setEditing("new")}>Add a printer</Button>}>
                    Print the network settings slip from your printer to find its IP address, then add it here.
                  </EmptyState>
                </Panel>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2">
                  {data.printers.map((p) => (
                    <li key={p.id} className="flex flex-col rounded-2xl bg-card p-5 shadow-card ring-1 ring-border">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-heading text-lg leading-tight font-semibold">{p.name}</p>
                        <Pill tone={p.isActive ? "good" : "neutral"}>{p.isActive ? "On" : "Off"}</Pill>
                      </div>
                      <dl className="mt-3 flex-1 space-y-1 text-sm text-muted-foreground">
                        <dd>{ROLE[p.role]}, {p.paperWidth} mm</dd>
                        <dd>{CONNECTION[p.connection]}{p.host ? `, ${p.host}:${p.port}` : ""}</dd>
                        <dd>{p.autoPrint ? "Prints by itself" : "Prints when asked"}{p.openDrawer ? ", opens the cash drawer" : ""}</dd>
                      </dl>
                      <div className="mt-4 flex gap-2">
                        <Button variant="outline" size="sm" disabled={test.isPending} onClick={() => test.mutate(p.id)}>Print a test</Button>
                        <Button variant="ghost" size="sm" onClick={() => setEditing(p)}>Edit</Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <Panel title="Recent slips" flush>
                <ul className="divide-y border-t text-sm">
                  {data.jobs.map((job) => {
                    const { label, tone } = JOB[job.status] ?? { label: job.status, tone: "neutral" as const };
                    return (
                      <li key={job.id} className="flex items-center gap-3 px-5 py-3">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{job.title}</span>
                          <span className="block text-xs text-muted-foreground">{job.printer?.name ?? "Removed printer"}, {timeAgo(job.createdAt)}{job.error && `. ${job.error}`}</span>
                        </span>
                        <Pill tone={tone}>{label}</Pill>
                        {job.status === "FAILED" && (
                          <Button variant="ghost" size="icon-sm" aria-label={`Print ${job.title} again`} onClick={() => retry.mutate(job.id)}><RotateCw /></Button>
                        )}
                      </li>
                    );
                  })}
                  {data.jobs.length === 0 && <li className="px-5 py-8 text-center text-muted-foreground">Nothing printed yet.</li>}
                </ul>
              </Panel>
            </div>
            <Panel
              title="Print agent"
              description={data.directPrinting ? "Only needed for printers this server cannot reach." : "Needed here, because this server runs in the cloud and your printers are on the restaurant's own network."}
            >
              <p className="text-sm">A small program that stays open on one computer at the restaurant and passes slips to your printers.</p>
              <ul className="my-4 space-y-3">
                {data.agents.map((agent) => (
                  <li key={agent.id} className="flex items-center gap-3 text-sm">
                    <MonitorSmartphone className="size-5 text-muted-foreground" strokeWidth={1.7} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{agent.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {online(agent) ? "Connected" : agent.lastSeenAt ? `Last seen ${timeAgo(agent.lastSeenAt)}` : "Not connected yet"}, key ends {agent.lastFour}
                      </span>
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => confirm(`Remove ${agent.name}? It will stop printing.`) && unlink.mutate(agent.id)}>Remove</Button>
                  </li>
                ))}
              </ul>
              <Button variant="outline" onClick={() => setConnecting(true)}>Connect a computer</Button>
            </Panel>
          </div>
        )}
      </Async>
      {editing && query.data && <PrinterDialog printer={editing === "new" ? null : editing} direct={query.data.directPrinting} onClose={() => setEditing(null)} />}
      {connecting && <AgentDialog onClose={() => setConnecting(false)} />}
    </>
  );
}

function PrinterDialog({ printer, direct, onClose }: { printer: Printer | null; direct: boolean; onClose: () => void }) {
  const stations = useBranchQuery<{ id: string; name: string }[]>("stations", "/menu/stations");
  const [connection, setConnection] = useState<Connection>(printer?.connection ?? (direct ? "NETWORK" : "AGENT"));
  const [paperWidth, setPaperWidth] = useState<58 | 80>(printer?.paperWidth ?? 80);
  const [role, setRole] = useState(printer?.role ?? "BOTH");
  const [flags, setFlags] = useState({ autoPrint: printer?.autoPrint ?? true, openDrawer: printer?.openDrawer ?? false, isActive: printer?.isActive ?? true });
  const save = useBranchMutation<unknown>((body) => ({ method: printer ? "put" : "post", path: `/printing/printers${printer ? `/${printer.id}` : ""}`, body }), { invalidates: ["printing"], success: "Printer saved" });
  const remove = useBranchMutation(() => ({ method: "delete", path: `/printing/printers/${printer?.id}` }), { invalidates: ["printing"], success: "Printer removed" });
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{printer ? `Edit ${printer.name}` : "Add a printer"}</DialogTitle></DialogHeader>
        <form
          className="grid grid-cols-2 gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = Object.fromEntries(new FormData(event.currentTarget));
            save.mutate({ name: form.name, host: form.host || null, port: form.port || 9100, stationId: form.stationId || null, connection, paperWidth, role, ...flags }, { onSuccess: onClose });
          }}
        >
          <Field label="Name" className="col-span-2">{(id) => <Input id={id} name="name" required maxLength={60} placeholder="Counter, Tandoor…" defaultValue={printer?.name} />}</Field>
          <div className="col-span-2">
            <p className="mb-1.5 text-sm font-medium">How is it connected?</p>
            <Segmented label="Connection" value={connection} onChange={setConnection} options={[...(direct ? [{ value: "NETWORK" as const, label: "LAN or Wi-Fi" }, { value: "USB" as const, label: "USB" }] : []), { value: "AGENT", label: "Print agent" }]} />
            {connection === "USB" && <p className="mt-1.5 text-xs text-muted-foreground">Plugged into the computer that runs {BRAND}.</p>}
          </div>
          {connection !== "USB" && (
            <>
              <Field label="IP address" hint="On the slip your printer prints when you hold its feed button while switching it on.">{(id) => <Input id={id} name="host" required placeholder="192.168.1.50" defaultValue={printer?.host ?? ""} />}</Field>
              <Field label="Port">{(id) => <Input id={id} name="port" type="number" defaultValue={printer?.port ?? 9100} />}</Field>
            </>
          )}
          <Field label="Prints">{(id) => <NativeSelect id={id} value={role} onChange={(e) => setRole(e.target.value as Printer["role"])}>{Object.entries(ROLE).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</NativeSelect>}</Field>
          <div>
            <p className="mb-1.5 text-sm font-medium">Paper</p>
            <Segmented label="Paper width" value={paperWidth} onChange={setPaperWidth} options={[{ value: 80, label: "80 mm" }, { value: 58, label: "58 mm" }]} />
          </div>
          {role !== "RECEIPT" && (
            <Field label="Kitchen station" className="col-span-2">
              {(id) => (
                <NativeSelect id={id} name="stationId" key={stations.data ? "loaded" : "loading"} defaultValue={printer?.stationId ?? ""}>
                  <option value="">Every station</option>
                  {stations.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </NativeSelect>
              )}
            </Field>
          )}
          <div className="col-span-2 divide-y rounded-xl border">
            {([["autoPrint", "Print by itself when an order is sent or a bill is paid"], ["openDrawer", "Open the cash drawer after a cash bill"], ["isActive", "Printer is in use"]] as const).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                {label}
                <Switch checked={flags[key]} onCheckedChange={(on) => setFlags({ ...flags, [key]: on })} />
              </label>
            ))}
          </div>
          <div className="col-span-2 flex justify-between">
            {printer ? <Button type="button" variant="ghost" className="text-destructive" onClick={() => confirm(`Remove ${printer.name}?`) && remove.mutate(undefined, { onSuccess: onClose })}>Remove</Button> : <span />}
            <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save printer"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AgentDialog({ onClose }: { onClose: () => void }) {
  const create = useBranchMutation<string, { token: string; name: string }>((name) => ({ method: "post", path: "/printing/agents", body: { name } }), { invalidates: ["printing"] });
  const command = create.data && `node agent.mjs --server ${window.location.origin} --token ${create.data.token}`;
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{create.data ? `Start it on ${create.data.name}` : "Connect a computer"}</DialogTitle>
          <DialogDescription>{create.data ? "Copy this now. The key is shown only once." : "Use one that stays on during service, on the same network as the printers."}</DialogDescription>
        </DialogHeader>
        {command ? (
          <ol className="list-decimal space-y-4 pl-5 text-sm">
            <li>Install Node.js 18 or newer on that computer.</li>
            <li><a href="/downloads/print-agent.mjs" download="agent.mjs" className="font-medium text-primary hover:underline">Download the print agent</a>.</li>
            <li>
              In the folder you saved it to, run:
              <div className="mt-2 flex items-start gap-2 rounded-lg bg-muted p-3">
                <code className="min-w-0 flex-1 text-xs break-all">{command}</code>
                <Button variant="ghost" size="icon-sm" aria-label="Copy the command" onClick={() => copyText(command).then(() => toast.success("Copied"))}><Copy /></Button>
              </div>
            </li>
            <li>This page says “Connected” within a few seconds.</li>
          </ol>
        ) : (
          <form
            className="flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              create.mutate(String(new FormData(event.currentTarget).get("name")));
            }}
          >
            <Field label="What do you call it?" className="flex-1">{(id) => <Input id={id} name="name" required defaultValue="Counter PC" maxLength={60} />}</Field>
            <Button type="submit" disabled={create.isPending}>Create key</Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
