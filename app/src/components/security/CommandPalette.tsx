import { useEffect, useMemo, useState } from "react";
import { Command } from "cmdk";
import type { AppView } from "@/lib/security/store";
import { cn } from "@/lib/utils";

export type PaletteAction = {
  id: string;
  label: string;
  hint?: string;
  group: string;
  run: () => void;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: (v: AppView) => void;
  onRunProfile: () => void;
  onExportJson: () => void;
  onExportSarif: () => void;
  onExportMd: () => void;
  onToggleTail: () => void;
};

export function CommandPalette({
  open,
  onOpenChange,
  onNavigate,
  onRunProfile,
  onExportJson,
  onExportSarif,
  onExportMd,
  onToggleTail,
}: Props) {
  const [q, setQ] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
      if (e.key === "Escape" && open) onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) setQ("");
  }, [open]);

  const actions = useMemo<PaletteAction[]>(
    () => [
      {
        id: "run",
        label: "Run 10-agent security profile",
        hint: "⌘R path",
        group: "Actions",
        run: () => {
          onRunProfile();
          onOpenChange(false);
        },
      },
      {
        id: "nav-sec",
        label: "Go to Security profile",
        group: "Navigate",
        run: () => {
          onNavigate("security");
          onOpenChange(false);
        },
      },
      {
        id: "nav-op",
        label: "Go to ONE_PRODUCT lock",
        group: "Navigate",
        run: () => {
          onNavigate("one-product");
          onOpenChange(false);
        },
      },
      {
        id: "nav-pl",
        label: "Go to Plugin packager",
        group: "Navigate",
        run: () => {
          onNavigate("plugin");
          onOpenChange(false);
        },
      },
      {
        id: "nav-gh",
        label: "Go to GitHub control",
        group: "Navigate",
        run: () => {
          onNavigate("github");
          onOpenChange(false);
        },
      },
      {
        id: "tail",
        label: "Toggle live log tail",
        group: "Actions",
        run: () => {
          onToggleTail();
          onOpenChange(false);
        },
      },
      {
        id: "ex-json",
        label: "Export findings JSON",
        group: "Export",
        run: () => {
          onExportJson();
          onOpenChange(false);
        },
      },
      {
        id: "ex-sarif",
        label: "Export findings SARIF",
        group: "Export",
        run: () => {
          onExportSarif();
          onOpenChange(false);
        },
      },
      {
        id: "ex-md",
        label: "Export markdown report",
        group: "Export",
        run: () => {
          onExportMd();
          onOpenChange(false);
        },
      },
    ],
    [
      onExportJson,
      onExportMd,
      onExportSarif,
      onNavigate,
      onOpenChange,
      onRunProfile,
      onToggleTail,
    ],
  );

  if (!open) return null;

  const groups = [...new Set(actions.map((a) => a.group))];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[12vh] backdrop-blur-[2px]">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close command palette"
        onClick={() => onOpenChange(false)}
      />
      <Command
        className="relative z-10 w-full max-w-lg overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] shadow-2xl"
        label="Command palette"
        shouldFilter
      >
        <div className="border-b border-[var(--color-border)] px-3">
          <Command.Input
            value={q}
            onValueChange={setQ}
            placeholder="Run action, navigate, export…"
            className="h-12 w-full bg-transparent text-sm text-[var(--color-fg)] outline-none placeholder:text-[var(--color-subtle)]"
            autoFocus
          />
        </div>
        <Command.List className="max-h-72 overflow-y-auto p-2 scrollbar-thin">
          <Command.Empty className="px-3 py-6 text-center text-sm text-[var(--color-muted)]">
            No matching actions
          </Command.Empty>
          {groups.map((g) => (
            <Command.Group
              key={g}
              heading={g}
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--color-subtle)]"
            >
              {actions
                .filter((a) => a.group === g)
                .map((a) => (
                  <Command.Item
                    key={a.id}
                    value={`${a.label} ${a.group}`}
                    onSelect={() => a.run()}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-md)] px-2.5 py-2.5 text-sm text-[var(--color-fg)]",
                      "data-[selected=true]:bg-[var(--color-elevated)]",
                    )}
                  >
                    <span>{a.label}</span>
                    {a.hint ? (
                      <span className="font-mono text-[10px] text-[var(--color-subtle)]">{a.hint}</span>
                    ) : null}
                  </Command.Item>
                ))}
            </Command.Group>
          ))}
        </Command.List>
        <div className="border-t border-[var(--color-border)] px-3 py-2 font-mono text-[10px] text-[var(--color-subtle)]">
          Ctrl/⌘ K · Esc close
        </div>
      </Command>
    </div>
  );
}
