// path: packages\core\src\ai\approval\fingerprint.ts


import { createHash } from "node:crypto";

import type { AIPlan } from "../planning/index.js";

function canonicalize(value: unknown): unknown {
    if (Array.isArray(value)) {
        return value.map(canonicalize);
    }

    if (value !== null && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([key, entry]) => [
                    key,
                    canonicalize(entry),
                ]),
        );
    }

    return value;
}

export function fingerprintAIPlan(plan: AIPlan): string {
    const content = JSON.stringify(canonicalize({
        id: plan.id,
        version: plan.version,
        summary: plan.summary,
        tasks: plan.tasks,
    }));

    return createHash("sha256")
        .update(content)
        .digest("hex");
}
