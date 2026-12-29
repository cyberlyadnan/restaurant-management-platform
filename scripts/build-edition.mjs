#!/usr/bin/env node
// Makes the copy of the code a self-hosting client receives: only the files of
// the plan they bought. The main repository is never changed.
//
//   node scripts/build-edition.mjs starter ../restropulse-starter
//
// What belongs to which plan is listed in editions/manifest.json.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TIERS = ["starter", "professional", "premium", "enterprise"];
const [tier, target] = process.argv.slice(2);
if (!TIERS.includes(tier) || !target) fail(`Usage: node scripts/build-edition.mjs <${TIERS.join("|")}> <new folder>`);

const out = resolve(target);
if (existsSync(out) && readdirSync(out).length) fail(`${out} is not empty. Choose a new folder.`);
if (`${out}/`.startsWith(`${root}/`)) fail("Choose a folder outside this repository.");

const manifest = JSON.parse(readFileSync(join(root, "editions/manifest.json"), "utf8"));
const kept = TIERS.slice(1, TIERS.indexOf(tier) + 1);
const dropped = [...TIERS.slice(TIERS.indexOf(tier) + 1), "saas"];
const groups = (name) => Object.values(manifest[name]).flat();
const removed = [...dropped.flatMap(groups), ...manifest.neverShip];

// Every path in the manifest must exist, or a renamed file would slip into a cheaper plan.
const missing = [...TIERS.slice(1), "saas"].flatMap(groups).concat(manifest.neverShip).filter((p) => !existsSync(join(root, p)));
if (missing.length) fail(`editions/manifest.json lists files that are gone:\n  ${missing.join("\n  ")}`);

const isRemoved = (file) => removed.some((path) => file === path || file.startsWith(`${path}/`));
const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 })
  .split("\0")
  .filter((file) => file && existsSync(join(root, file)) && !isRemoved(file));
for (const file of files) {
  mkdirSync(dirname(join(out, file)), { recursive: true });
  cpSync(join(root, file), join(out, file));
}

for (const [from, to] of Object.entries(manifest.replace)) {
  mkdirSync(dirname(join(out, to)), { recursive: true });
  renameSync(join(out, from), join(out, to));
}
rmSync(join(out, "apps/web/editions/self-hosted"), { recursive: true, force: true });

// Slots: the real one for plans that are in, the empty one for plans that are out.
const slots = join(out, "apps/web/editions/slots");
for (const stub of readdirSync(slots).filter((f) => f.endsWith(".stub.tsx"))) {
  const real = join(slots, stub.replace(".stub", ""));
  if (existsSync(real)) rmSync(join(slots, stub));
  else renameSync(join(slots, stub), real);
}

const upper = (name) => name.toUpperCase();
const navExports = (name) => {
  const source = readFileSync(join(out, `apps/web/editions/nav/${name}.ts`), "utf8");
  return [...source.matchAll(/export const (\w+)/g)].map((m) => m[1]);
};
const nav = ["core", ...kept].map((name) => [name, navExports(name)]);
const spread = (suffix) => nav.flatMap(([, names]) => names.filter((n) => n.endsWith(suffix))).map((n) => `...${n}`).join(", ");
write("apps/web/editions/nav/index.ts", [
  ...nav.map(([name, names]) => `import { ${names.join(", ")} } from "./${name}";`),
  'import type { NavItem, SectionTab } from "./types";',
  "",
  `export const NAV_ITEMS: NavItem[] = [${spread("_NAV")}];`,
  `export const SETTINGS_TABS: SectionTab[] = [${spread("_SETTINGS")}];`,
  `export const STOCK_TABS: SectionTab[] = [${spread("_STOCK")}];`,
]);
write("apps/backend/src/editions/index.ts", [
  "import type { Type } from '@nestjs/common';",
  ...kept.map((name) => `import { ${upper(name)}_MODULES } from './${name}.modules';`),
  "",
  `export const EDITION_MODULES: Type[] = [${kept.map((name) => `...${upper(name)}_MODULES`).join(", ")}];`,
]);
write("apps/backend/src/editions/edition.ts", [
  "import type { PlanTier } from '@nodedr-restaurant/types';",
  "",
  `export const EDITION: PlanTier = '${tier}';`,
  "export const SELF_HOSTED: boolean = true;",
]);

const backendPackage = JSON.parse(readFileSync(join(out, "apps/backend/package.json"), "utf8"));
for (const script of ["prisma:seed", "test:e2e"]) delete backendPackage.scripts[script];
delete backendPackage.prisma?.seed;
write("apps/backend/package.json", [JSON.stringify(backendPackage, null, 2)]);
const rootPackage = JSON.parse(readFileSync(join(out, "package.json"), "utf8"));
delete rootPackage.scripts["build-windows-msix"];
write("package.json", [JSON.stringify(rootPackage, null, 2)]);

const name = tier[0].toUpperCase() + tier.slice(1);
write("README.md", [
  `# Growth Restro ${name}`,
  "",
  "Runs on one server or computer with Docker.",
  "",
  "1. Copy `.env.example` to `.env`. Set `JWT_SECRET` (use the output of `openssl rand -hex 32`) and `POSTGRES_PASSWORD`.",
  "2. Run `docker compose up -d --build`.",
  "3. Open `http://<server address>:1995/register` and create the owner's login. This works once.",
  "",
  "Behind HTTPS, also set `COOKIE_SECURE=true` and `FRONTEND_ORIGIN` to your address.",
  "",
  "Back up the database every day:",
  "",
  "```bash",
  "docker compose exec -T postgres pg_dump -U nodedr nodedr_restaurant | gzip > backup-$(date +%F).sql.gz",
  "```",
  "",
  "To move to a higher plan, replace these files with that plan's copy, keep your `.env`, and run step 2 again. Your data stays: every plan uses the same database.",
  "",
  "Licensed under AGPL-3.0. See `LICENSE`.",
]);

// Nothing left may point at a file that was taken out.
const broken = [];
for (const file of walk(join(out, "apps"))) {
  if (!/\.(ts|tsx|mts|mjs)$/.test(file)) continue;
  for (const [, spec] of readFileSync(file, "utf8").matchAll(/(?:from|import|import\(|require\()\s*["']((?:\.{1,2}|@)\/[^"']*)["']/g)) {
    const base = spec.startsWith("@/") ? join(out, "apps/web", spec.slice(2)) : resolve(dirname(file), spec);
    if (!["", ".ts", ".tsx", ".js", ".mjs", "/index.ts", "/index.tsx"].some((end) => existsSync(base + end))) broken.push(`${file.slice(out.length + 1)} -> ${spec}`);
  }
}
if (broken.length) fail(`The copy still points at files outside ${name}. Move the import into a slot or list the file in the manifest:\n  ${broken.join("\n  ")}`);

console.log(`${name} copy ready in ${out}: ${[...walk(out)].length} files, ${dropped.length} plan groups left out.`);
console.log("Check it with: pnpm install && pnpm typecheck && pnpm build");

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}
function write(path, lines) {
  writeFileSync(join(out, path), `${lines.join("\n")}\n`);
}
function fail(message) {
  console.error(message);
  process.exit(1);
}
