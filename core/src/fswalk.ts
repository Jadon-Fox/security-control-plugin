import { promises as fs } from "node:fs";
import path from "node:path";

const DEFAULT_EXCLUDE_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  ".vercel",
  ".output",
  ".next",
  ".turbo",
  "coverage",
]);

export interface WalkOpts {
  /** Max files returned. */
  maxFiles?: number;
  /** Skip files larger than this. */
  maxBytes?: number;
  excludeDirs?: ReadonlySet<string>;
  /** Only return files whose basename matches. */
  match?: (name: string) => boolean;
}

/**
 * Lists regular files under `root` as root-relative POSIX paths. Never follows
 * symlinks, so a link inside the tree cannot lead the scan outside it.
 */
export async function walk(root: string, opts: WalkOpts = {}): Promise<string[]> {
  const maxFiles = opts.maxFiles ?? 5000;
  const maxBytes = opts.maxBytes ?? 1_000_000;
  const exclude = opts.excludeDirs ?? DEFAULT_EXCLUDE_DIRS;
  const out: string[] = [];

  async function visit(dir: string): Promise<void> {
    if (out.length >= maxFiles) return;
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      if (out.length >= maxFiles) return;
      const full = path.join(dir, ent.name);
      if (ent.isSymbolicLink()) continue;
      if (ent.isDirectory()) {
        if (!exclude.has(ent.name)) await visit(full);
      } else if (ent.isFile()) {
        if (opts.match && !opts.match(ent.name)) continue;
        try {
          const st = await fs.stat(full);
          if (st.size > maxBytes) continue;
        } catch {
          continue;
        }
        out.push(path.relative(root, full).split(path.sep).join("/"));
      }
    }
  }

  await visit(root);
  return out;
}

export async function readText(root: string, rel: string): Promise<string | null> {
  try {
    const buf = await fs.readFile(path.join(root, rel));
    if (buf.includes(0)) return null; // binary
    return buf.toString("utf8");
  } catch {
    return null;
  }
}

/** A file that opts out of scanning wholesale (scanner fixtures, pattern tables). */
export const ALLOW_FILE_MARKER = "scc:allow-file";

/** Like readText, but returns null for binary files and files carrying the allow-file marker near the top. */
export async function readScannable(root: string, rel: string): Promise<string | null> {
  const text = await readText(root, rel);
  if (text === null) return null;
  return text.split("\n", 20).some((l) => l.includes(ALLOW_FILE_MARKER)) ? null : text;
}
