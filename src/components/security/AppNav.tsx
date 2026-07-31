import { cn } from "@/lib/utils";
import type { AppView } from "@/lib/security/store";
import { Box, Github, Package, Shield } from "lucide-react";

const TABS: { id: AppView; label: string; short: string; icon: typeof Shield }[] = [
  { id: "security", label: "Security profile", short: "Security", icon: Shield },
  { id: "one-product", label: "ONE_PRODUCT lock", short: "Lock", icon: Box },
  { id: "plugin", label: "Plugin pack", short: "Plugin", icon: Package },
  { id: "github", label: "GitHub control", short: "GitHub", icon: Github },
];

type Props = {
  view: AppView;
  onChange: (v: AppView) => void;
};

export function AppNav({ view, onChange }: Props) {
  return (
    <nav
      className="flex gap-1 overflow-x-auto scrollbar-thin rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1"
      aria-label="Control surfaces"
    >
      {TABS.map((t) => {
        const Icon = t.icon;
        const active = view === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            className={cn(
              "flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm transition-colors sm:justify-start",
              active
                ? "bg-[var(--color-elevated)] text-[var(--color-fg)] shadow-sm ring-1 ring-[var(--color-border-strong)]"
                : "text-[var(--color-muted)] hover:bg-[var(--color-elevated)]/50 hover:text-[var(--color-fg)]",
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0",
                active ? "text-[var(--color-accent)]" : "text-[var(--color-subtle)]",
              )}
            />
            <span className="hidden sm:inline">{t.label}</span>
            <span className="sm:hidden">{t.short}</span>
          </button>
        );
      })}
    </nav>
  );
}
