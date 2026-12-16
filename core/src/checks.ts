import type { Check } from "./check.ts";
import { checks as deps } from "./scanners/deps.ts";
import { checks as headers } from "./scanners/headers.ts";
import { checks as host } from "./scanners/host.ts";
import { checks as logs } from "./scanners/logs.ts";
import { checks as ports } from "./scanners/ports.ts";
import { checks as secrets } from "./scanners/secrets.ts";
import { checks as staticChecks } from "./scanners/static.ts";

export const ALL_CHECKS: readonly Check[] = [...headers, ...ports, ...secrets, ...deps, ...host, ...logs, ...staticChecks];
