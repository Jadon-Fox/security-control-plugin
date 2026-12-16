import { createHash } from "node:crypto";

/**
 * Stable identity for a finding across runs. `subject` must not include
 * volatile data (line numbers, timestamps); use a file path, a port, a header
 * name, or a hash of the masked match.
 */
export function fingerprint(ruleId: string, subject: string): string {
  return createHash("sha256").update(`${ruleId}\n${subject}`).digest("hex").slice(0, 32);
}
