import path from "node:path";

import type { FileEdit } from "../../core/src/editor/types.js";
import type { EngineResult } from "../../core/src/engine/types.js";

export function formatPreview(
    result: EngineResult,
    projectRoot: string,
): string {
    if (!result.success) {
        return result.diagnostics.join("\n");
    }

    const fileCount = new Set(
        result.edits.map((edit) => edit.path),
    ).size;

    const summary = [
        `Preview: ${result.operations.length} operation${plural(result.operations.length)}, ${fileCount} file${plural(fileCount)} affected.`,
        "",
    ];

    return [
        ...summary,
        ...result.edits.map((edit) =>
            formatUnifiedDiff(edit, displayPath(edit.path, projectRoot)),
        ),
    ].join("\n");
}

export function formatUnifiedDiff(
    edit: FileEdit,
    filePath: string,
): string {
    const original = edit.original.split(/\r?\n/);
    const updated = edit.updated.split(/\r?\n/);
    const prefix = commonPrefix(original, updated);
    const suffix = commonSuffix(original, updated, prefix);
    const removed = original.slice(prefix, original.length - suffix);
    const added = updated.slice(prefix, updated.length - suffix);
    const line = prefix + 1;

    return [
        `--- a/${filePath}`,
        `+++ b/${filePath}`,
        `@@ -${line},${removed.length} +${line},${added.length} @@`,
        ...removed.map((content) => `-${content}`),
        ...added.map((content) => `+${content}`),
    ].join("\n");
}

function displayPath(
    filePath: string,
    projectRoot: string,
): string {
    const relative = path.relative(projectRoot, filePath);

    return relative && !relative.startsWith("..")
        ? relative.replaceAll(path.sep, "/")
        : filePath.replaceAll(path.sep, "/");
}

function commonPrefix(
    original: readonly string[],
    updated: readonly string[],
): number {
    let index = 0;

    while (
        index < original.length &&
        index < updated.length &&
        original[index] === updated[index]
    ) {
        index += 1;
    }

    return index;
}

function commonSuffix(
    original: readonly string[],
    updated: readonly string[],
    prefix: number,
): number {
    let index = 0;

    while (
        index < original.length - prefix &&
        index < updated.length - prefix &&
        original[original.length - index - 1] ===
            updated[updated.length - index - 1]
    ) {
        index += 1;
    }

    return index;
}

function plural(
    count: number,
): string {
    return count === 1 ? "" : "s";
}
