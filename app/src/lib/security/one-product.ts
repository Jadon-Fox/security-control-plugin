export type GateStatus = "pass" | "fail" | "warn" | "na";

export type HonestyGate = {
  id: string;
  layer: "binary" | "runner" | "test" | "design" | "meta";
  title: string;
  detail: string;
  status: GateStatus;
  severity: "p0" | "p1" | "p2" | "info";
  fix?: string;
};

/** Static second-look model from tip b1c6032 review — demo-accurate checklist */
export function buildOneProductGates(opts?: { includeP1Bypass?: boolean }): HonestyGate[] {
  const includeP1 = opts?.includeP1Bypass ?? true;
  const gates: HonestyGate[] = [
    {
      id: "C-HARD-BLOCK",
      layer: "binary",
      title: "HARD_BLOCK product_lora without combined A+B",
      detail: "model_step_real.c refuses --lora_train_b 0 / ORCH_LORA_TRAIN_B=0 under product_lora",
      status: "pass",
      severity: "p0",
    },
    {
      id: "C-FORCE-B",
      layer: "binary",
      title: "product_lora forces lora_train_b=1 when already truthy",
      detail: "Lock sets c->lora_train_b = 1 after gate",
      status: "pass",
      severity: "p0",
    },
    {
      id: "C-BOARD",
      layer: "binary",
      title: "Board emits one_combined_A_B + lora_train_b:true",
      detail: "Hardcoded board fields under product_lora path (no dual narrative %s)",
      status: "pass",
      severity: "p0",
    },
    {
      id: "C-B-SITES",
      layer: "binary",
      title: "Five-site B AdaLomo call sites",
      detail: "lm_head, o_proj, down_proj, gate_up, qkv — adalomo(d_lora_B*) × 5",
      status: "pass",
      severity: "p0",
    },
    {
      id: "R-F4",
      layer: "runner",
      title: "run_product_f4_lora refuses B=0",
      detail: "export ORCH_LORA_TRAIN_B=1 + exit 2 on 0",
      status: "pass",
      severity: "p0",
    },
    {
      id: "R-MULTI",
      layer: "runner",
      title: "run_product_lora_multisite refuses B=0 + nested export",
      detail: "_export_nested_env includes ORCH_LORA_TRAIN_B=1",
      status: "pass",
      severity: "p0",
    },
    {
      id: "R-F6B",
      layer: "runner",
      title: "F6b runners declare ONE_PRODUCT / B=1",
      detail: "Shell declare + binary enforce; nested env weaker than multisite",
      status: "warn",
      severity: "p2",
      fix: "Copy multisite nested ORCH_LORA_TRAIN_B=1 into F4/F6b flock re-exec",
    },
    {
      id: "T-ONE",
      layer: "test",
      title: "test_one_product_lock.sh GREEN",
      detail: "Source markers + runners + no train_ok true",
      status: "pass",
      severity: "p0",
    },
    {
      id: "T-B1",
      layer: "test",
      title: "test_board_emits_lora_train_b_field.sh GREEN",
      detail: "Board honesty for lora_train_b field",
      status: "pass",
      severity: "p0",
    },
    {
      id: "T-B3",
      layer: "test",
      title: "test_lora_b_sites_contract.sh GREEN (5 B sites)",
      detail: "adalomo_trained_all_sites + full multi-site B",
      status: "pass",
      severity: "p0",
    },
    {
      id: "D-FOREVER",
      layer: "design",
      title: "ONE_PRODUCT design FOREVER lock",
      detail: "docs/designs/2026-07-29-ONE_PRODUCT_LORA_A_B.md seals dual path closed",
      status: "pass",
      severity: "info",
    },
  ];

  if (includeP1) {
    gates.push({
      id: "C-P1-ORDER",
      layer: "binary",
      title: "F6b imply product_lora AFTER ONE_PRODUCT lock",
      detail:
        "parse_cli enables product_lora from --lora_save/--lora_load after HARD_BLOCK; B=0 can bypass",
      status: "fail",
      severity: "p1",
      fix: "Re-run ONE_PRODUCT lock at end of parse_cli after all product_lora implies",
    });
  }

  gates.push({
    id: "M-BIN",
    layer: "meta",
    title: "Binary markers in rebuilt model_step_real",
    detail: "rg -a ONE_PRODUCT / one_combined_A_B / adalomo_trained_all_sites",
    status: "na",
    severity: "p2",
    fix: "Rebuild product binary on GPU host; re-run honesty gates",
  });

  return gates;
}

export function gateScore(gates: HonestyGate[]): {
  pass: number;
  fail: number;
  warn: number;
  na: number;
  foreverReady: boolean;
} {
  const pass = gates.filter((g) => g.status === "pass").length;
  const fail = gates.filter((g) => g.status === "fail").length;
  const warn = gates.filter((g) => g.status === "warn").length;
  const na = gates.filter((g) => g.status === "na").length;
  const foreverReady = fail === 0 && gates.every((g) => g.severity !== "p0" || g.status === "pass");
  return { pass, fail, warn, na, foreverReady };
}

export const P1_PATCH_SNIPPET = `/* after all product_lora implies (F6b save/load, etc.) */
if (c->product_lora) {
    if (!c->lora_train_b) {
        fprintf(stderr,
                "HARD_BLOCK: product_lora requires ONE_PRODUCT combined "
                "A+B (refuse --lora_train_b 0 / ORCH_LORA_TRAIN_B=0)\\n");
        return -1;
    }
    c->lora_train_b = 1;
    fprintf(stderr,
            "product_lora: ONE_PRODUCT combined A+B locked "
            "(lora_train_b=1 all sites)\\n");
}
`;
