import { SECRET_PATTERNS } from "./secret-patterns.ts";

/** Replace every secret-looking span with a typed placeholder. */
export function redact(text: string): string {
  let out = text;
  for (const p of SECRET_PATTERNS) {
    out = out.replace(new RegExp(p.re.source, p.re.flags), `[redacted:${p.id}]`);
  }
  return out;
}

/** True when `text` contains anything redact() would change. */
export function containsSecret(text: string): boolean {
  return SECRET_PATTERNS.some((p) => new RegExp(p.re.source, p.re.flags).test(text));
}
