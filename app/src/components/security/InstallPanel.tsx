const INSTALL = "grok plugin install security-control --trust";
const LOCAL = "grok plugin install /absolute/path/to/security-control-plugin --trust";

/** Static install help. The plugin files in the repo root are the source of truth. */
export function InstallPanel() {
  return (
    <section className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <h2 className="text-sm font-medium">Install the security-control plugin</h2>
      <p className="text-[12px] text-[var(--color-muted)]">
        The skill, command and references live in this repository root. This console does not
        generate or copy them.
      </p>
      <pre className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)] p-3 font-mono text-[12px]">
        {INSTALL}
        {"\n"}
        {LOCAL}
      </pre>
    </section>
  );
}
