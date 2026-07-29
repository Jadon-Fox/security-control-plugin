export type NobleHostInfo = {
  prettyName: string;
  versionId: string;
  codename: string;
  isNoble: boolean;
  kernel: string;
  arch: string;
  hasNmap: boolean;
  hasUfw: boolean;
  hasSs: boolean;
  hasJournalctl: boolean;
  hasTcpdump: boolean;
  aptKit: { pkg: string; present: boolean }[];
  notes: string[];
};
