export interface HostProfile {
  id: string;
  /** Reference file in the plugin that documents this release. */
  reference: string;
  matches(versionId: string): boolean;
}

/**
 * Profiles select documentation and expectations by VERSION_ID from
 * /etc/os-release. The codename is never hard-coded: it is read from the host.
 */
export const PROFILES: readonly HostProfile[] = [
  { id: "ubuntu-24.04", reference: "skills/security-profile/references/ubuntu-24-noble.md", matches: (v) => v === "24.04" },
  { id: "ubuntu-26.04", reference: "skills/security-profile/references/ubuntu-26-04.md", matches: (v) => v === "26.04" },
];

export function selectProfile(versionId: string): string {
  return PROFILES.find((p) => p.matches(versionId))?.id ?? "unknown";
}
