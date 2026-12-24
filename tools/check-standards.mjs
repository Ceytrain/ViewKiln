#!/usr/bin/env node
/**
 * ViewKiln cross-language coding standards and architecture redline checker.
 *
 * Verifies:
 *   1. C99 runtime redlines (zero malloc/stdio/mutable static globals, layering, zero demo hacks)
 *   2. LF line endings on tracked source files
 *   3. C99 strict syntax check (-std=c99 -Wall -Wextra -Wstrict-prototypes) when gcc/clang exists
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const errors = [];
const notices = [];

function walk(dir, exts, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === "target" || entry === "dist" || entry === "build" || entry === ".git") {
      continue;
    }
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, exts, out);
    else if (!exts || exts.has(extname(entry))) out.push(full);
  }
  return out;
}

function rel(p) {
  return relative(ROOT, p).replace(/\\/g, "/");
}

// 1. C99 runtime redline checks
const runtimeSrcFiles = walk(join(ROOT, "runtime/src"), new Set([".c", ".h"]));
const bannedDemoRe = /\b(bloom|dripper|shadcn|radix|lucide|framer)\b/i;
const mallocRe = /\b(malloc|calloc|realloc|free)\s*\(/;
const stdioRe = /#\s*include\s*<stdio\.h>|\bprintf\s*\(/;

for (const file of runtimeSrcFiles) {
  const r = rel(file);
  const text = readFileSync(file, "utf8");
  const lines = text.split("\n");

  // Track brace depth to detect mutable file-scope static globals in .c files.
  let depth = 0;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    const ln = i + 1;

    if (mallocRe.test(line) && !line.includes("ops.free")) {
      errors.push(`[C99 zero-heap] ${r}:${ln}: forbidden heap call: ${line}`);
    }
    if (stdioRe.test(line) && !line.startsWith("/*") && !line.startsWith("*")) {
      errors.push(`[C99 zero-stdio] ${r}:${ln}: forbidden stdio usage: ${line}`);
    }
    if (bannedDemoRe.test(line)) {
      errors.push(`[C99 generic] ${r}:${ln}: demo/library identifier leaked into runtime: ${line}`);
    }
    if (r.startsWith("runtime/src/render/") || r.startsWith("runtime/src/motion/")) {
      if (line.includes("vk_behavior_abi.h")) {
        errors.push(`[C99 layering] ${r}:${ln}: render/motion must not include vk_behavior_abi.h`);
      }
    }
    if (r.startsWith("runtime/src/transport/")) {
      const m = line.match(/^#\s*include\s+["<]([^">]+)[">]/);
      if (m && /(core|scene|render|motion|vm|workspace)\//.test(m[1])) {
        errors.push(`[C99 layering] ${r}:${ln}: transport must not include ${m[1]}`);
      }
    }
    if (file.endsWith(".c")) {
      if (
        depth === 0 &&
        line.startsWith("static ") &&
        !line.includes("(") &&
        !line.startsWith("static const ") &&
        !line.startsWith("static inline")
      ) {
        errors.push(`[C99 zero-global] ${r}:${ln}: mutable file-scope static global: ${line}`);
      }
      for (const ch of raw) {
        if (ch === "{") depth++;
        else if (ch === "}") depth--;
      }
    }
  }
}

// 2. External callers must never include *_internal.h
for (const dir of ["runtime/hosts", "runtime/ports", "ports"]) {
  for (const file of walk(join(ROOT, dir), new Set([".c", ".h"]))) {
    const text = readFileSync(file, "utf8");
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i++) {
      if (/^#\s*include\s+["<][^">]*_internal\.h[">]/.test(lines[i].trim())) {
        errors.push(`[C99 encapsulation] ${rel(file)}:${i + 1}: external file includes internal header`);
      }
    }
  }
}

// 3. LF line-ending check on core source trees
const lfDirs = ["runtime/src", "runtime/include", "runtime/ports", "ports"];
for (const dir of lfDirs) {
  for (const file of walk(join(ROOT, dir), new Set([".c", ".h", ".rs", ".ts"]))) {
    const buf = readFileSync(file);
    if (buf.includes(0x0d)) {
      errors.push(`[LF] ${rel(file)}: contains CRLF line endings`);
    }
  }
}

// 4. C99 strict compiler syntax check (if gcc or clang is on PATH)
const sourcesJson = JSON.parse(readFileSync(join(ROOT, "runtime/sources.json"), "utf8"));
const incDirs = (sourcesJson.include_dirs ?? ["include", "."]).map((d) => `-I${join(ROOT, "runtime", d)}`);
const cFiles = Object.values(sourcesJson.modules ?? {})
  .flat()
  .map((f) => join(ROOT, "runtime", f));

const cc = ["gcc", "clang"].find((bin) => spawnSync(bin, ["--version"], { stdio: "ignore" }).status === 0);
if (cc) {
  const res = spawnSync(
    cc,
    ["-std=c99", "-fsyntax-only", "-Wall", "-Wextra", "-Wstrict-prototypes", ...incDirs, ...cFiles],
    { encoding: "utf8" },
  );
  if (res.status !== 0 || (res.stderr && res.stderr.trim().length > 0)) {
    errors.push(`[C99 ${cc}] warnings/errors:\n${res.stderr.trim()}`);
  } else {
    notices.push(`C99 (${cc} -Wall -Wextra -Wstrict-prototypes): 0 warnings across ${cFiles.length} files`);
  }
} else {
  notices.push("C99 compiler check skipped (gcc/clang not found on PATH)");
}

for (const n of notices) console.log(`OK: ${n}`);
if (errors.length > 0) {
  console.error(`\nStandards check failed with ${errors.length} issue(s):\n`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log("Standards check passed.");
