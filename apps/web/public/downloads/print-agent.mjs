#!/usr/bin/env node
// Growth Restro print agent: passes slips from your account to the thermal
// printers on this network. Needs Node.js 18+ and nothing else.
//   node agent.mjs --server https://your-restropulse-address --token rpa_...
// RESTROPULSE_SERVER and RESTROPULSE_TOKEN work in place of the arguments.
import net from "node:net";
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: { server: { type: "string" }, token: { type: "string" } } });
const server = (values.server ?? process.env.RESTROPULSE_SERVER ?? "").replace(/\/+$/, "");
const token = values.token ?? process.env.RESTROPULSE_TOKEN ?? "";
if (!/^https?:\/\//.test(server) || !token) {
  console.error("Usage: node agent.mjs --server https://your-restropulse-address --token rpa_...");
  process.exit(1);
}

const POLL_MS = 2_000;
const RETRY_MS = 10_000;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (text) => console.log(`${new Date().toLocaleTimeString()}  ${text}`);

async function call(path, body = {}) {
  const response = await fetch(`${server}/api/v1/print-agent/${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 401) {
    console.error("This key is no longer valid. Create a new one under Printers.");
    process.exit(1);
  }
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  return response.json();
}

function send(host, port, data) {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host, port });
    socket.setTimeout(6_000, () => socket.destroy(new Error(`${host} did not answer. Is the printer on?`)));
    socket.once("error", reject);
    socket.once("connect", () => socket.end(data));
    socket.once("close", (failed) => !failed && resolve());
  });
}

/** Reported until the server hears it, so a printed slip is never printed twice. */
async function report(id, error) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      return await call(`jobs/${id}/result`, { error });
    } catch {
      await wait(attempt * 1_000);
    }
  }
  log("Could not tell the server about the last slip.");
}

async function print(job) {
  try {
    await send(job.host, job.port, Buffer.from(job.data, "base64"));
    log(`Printed ${job.title}`);
    await report(job.id, null);
  } catch (error) {
    log(`${job.title} failed: ${error.message}`);
    await report(job.id, error.message);
  }
}

let connected = false;
log(`Connecting to ${server}`);
for (;;) {
  try {
    const { jobs } = await call("claim");
    if (!connected) log("Connected. Keep this window open.");
    connected = true;
    // Printers work side by side; slips for one printer stay in order.
    const byPrinter = Map.groupBy ? Map.groupBy(jobs, (j) => `${j.host}:${j.port}`) : new Map([["all", jobs]]);
    await Promise.all([...byPrinter.values()].map(async (list) => {
      for (const job of list) await print(job);
    }));
    await wait(POLL_MS);
  } catch (error) {
    if (connected) log(`Lost the connection: ${error.message}. Trying again.`);
    connected = false;
    await wait(RETRY_MS);
  }
}
