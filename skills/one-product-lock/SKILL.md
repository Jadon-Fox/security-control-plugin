---
name: one-product-lock
description: >
  ONE_PRODUCT combined A+B LoRA lock for training_orchestrator product path:
  HARD_BLOCK product_lora without B, board one_combined_A_B, honesty gates
  (test_one_product_lock, B1, B3), runners refuse ORCH_LORA_TRAIN_B=0.
  Triggers: product LoRA, multi-site, train B, F4, F6b, honesty gate, dual path.
metadata:
  short-description: "ONE_PRODUCT A+B forever · honesty gates · no dual path"
---

# ONE_PRODUCT — combined A+B LoRA (no dual path)

**Forever product path.** There is one product LoRA step: train **A and B** together
(AdaLomo all product sites). Separate `A_*.bin` / `B_*.bin` are factors of `ΔW ≈ BA`,
not two products.

## Fail-closed layers

1. **Binary** (`model_step_real.c`): if `product_lora` and `lora_train_b` would be 0 →
   HARD_BLOCK + exit; force `lora_train_b=1`. Board emits
   `lora_product=one_combined_A_B` and `lora_train_b=true`.
2. **Runners** refuse `ORCH_LORA_TRAIN_B=0` and export `=1`:
   - `run_product_lora_multisite.sh`
   - `run_product_f4_lora.sh`
   - `run_product_f6b_multisite.sh` / `run_product_f6b_reload_continue.sh`
3. **Honesty tests** (must stay GREEN after rebuild):
   - `test_one_product_lock.sh`
   - `test_board_emits_lora_train_b_field.sh` (B1)
   - `test_lora_b_sites_contract.sh` (B3 — full multi-site B)

## P1 residual (do not ignore)

`parse_cli` must re-apply ONE_PRODUCT lock **after** F6b `--lora_save` / `--lora_load`
implies `product_lora`. Otherwise B=0 can bypass HARD_BLOCK while board hardcodes A+B.

```c
/* after all product_lora implies */
if (c->product_lora) {
    if (!c->lora_train_b) {
        fprintf(stderr,
                "HARD_BLOCK: product_lora requires ONE_PRODUCT combined "
                "A+B (refuse --lora_train_b 0 / ORCH_LORA_TRAIN_B=0)\n");
        return -1;
    }
    c->lora_train_b = 1;
}
```

## What agents must not re-open

| Bad re-open | Correct |
|-------------|---------|
| A-only for speed then B later | One product step trains A+B |
| F4 single vs multi as different products | Same product; multi = more sites |
| Factor files as two products | Factors of `ΔW ≈ BA` |
| `ORCH_LORA_TRAIN_B=0` "just for smoke" | exit 2 / HARD_BLOCK |

## Quick verify

```bash
export ROOT=/path/to/training_orchestrator
bash "$ROOT/scripts/test_one_product_lock.sh"
bash "$ROOT/scripts/test_board_emits_lora_train_b_field.sh"
bash "$ROOT/scripts/test_lora_b_sites_contract.sh"
# expect: TEST_*_GREEN product=one_combined_A_B
```
