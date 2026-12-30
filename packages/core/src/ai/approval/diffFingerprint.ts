// path: packages\core\src\ai\approval\diffFingerprint.ts

import { createHash } from "node:crypto";

import type { FileEdit } from "../../editor/types.js";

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

export function fingerprintAIDiff(
    edits: readonly FileEdit[],
): string {
    const content = JSON.stringify(canonicalize(edits));

    return createHash("sha256")
        .update(content)
        .digest("hex");
}