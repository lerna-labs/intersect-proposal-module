// Usage: node check-release-archive.mjs <extracted-archive-dir>
// Fails when a shipped script imports a file the archive lacks, or a package that
// `npm ci --omit=dev` would not install (declared, or a non-dev entry in the lockfile).
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { builtinModules } from "node:module";
import { dirname, join, resolve } from "node:path";

const root = resolve(process.argv[2] ?? ".");
const deps = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).dependencies ?? {};
const locked = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")).packages ?? {};
const installed = (n) =>
  n in deps || (`node_modules/${n}` in locked && !locked[`node_modules/${n}`].dev);
const re = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)(["'])([^"'\n]+)\1/g;

const files = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory()
      ? n === "public"
        ? []
        : files(p)
      : /\.[cm]?js$/.test(n)
        ? [p]
        : [];
  });

const bad = [];
for (const file of files(root)) {
  for (const [, , spec] of readFileSync(file, "utf8").matchAll(re)) {
    if (spec.startsWith(".")) {
      const t = resolve(dirname(file), spec);
      if (!existsSync(t) || !statSync(t).isFile())
        bad.push(`${file.slice(root.length + 1)}: ${spec} is not in the archive`);
    } else {
      const name = spec
        .replace(/^node:/, "")
        .split("/")
        .slice(0, spec.startsWith("@") ? 2 : 1)
        .join("/");
      if (!builtinModules.includes(name) && !installed(name))
        bad.push(
          `${file.slice(root.length + 1)}: ${spec} is not a builtin or an installed dependency`,
        );
    }
  }
}
if (bad.length) {
  console.error(bad.join("\n"));
  process.exit(1);
}
console.log("release archive imports resolve");
