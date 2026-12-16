import path from "node:path";
import type { Target } from "./model.ts";

export const DEFAULT_OWNED: readonly string[] = ["127.0.0.1", "::1", "localhost"];

export class AuthorizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthorizationError";
  }
}

function normalizeHost(h: string): string {
  return h.trim().toLowerCase().replace(/^\[|\]$/g, "");
}

/** The authorization boundary, enforced in code. Throws unless `host` is owned. */
export function assertOwned(target: Pick<Target, "owned">, host: string): void {
  const h = normalizeHost(host);
  const ok = target.owned.map(normalizeHost).includes(h);
  if (!ok) {
    throw new AuthorizationError(
      `refusing to probe "${host}": not in the owned-host list (${target.owned.join(", ")})`,
    );
  }
}

export interface TargetInput {
  kind?: "app" | "host" | "both";
  root: string;
  origin?: string;
  owned?: readonly string[];
}

export function makeTarget(input: TargetInput): Target {
  const owned = input.owned ?? DEFAULT_OWNED;
  const target: Target = {
    kind: input.kind ?? "both",
    root: path.resolve(input.root),
    owned,
  };
  if (input.origin) {
    const url = new URL(input.origin);
    assertOwned(target, url.hostname);
    target.origin = url;
  }
  return target;
}

/** True when `candidate` is `root` or inside it (no symlink resolution). */
export function isWithin(root: string, candidate: string): boolean {
  const rel = path.relative(path.resolve(root), path.resolve(candidate));
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}
