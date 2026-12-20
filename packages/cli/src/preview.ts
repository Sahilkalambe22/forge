// path: packages\cli\src\preview.ts

import path from "node:path";

import type { FileEdit } from "../../core/src/editor/types.js";
import type { EngineResult } from "../../core/src/engine/types.js";

type DiffOperation = {
    type: "equal" | "insert" | "delete";
    content: string;
};

type DiffLine = DiffOperation & {
    oldLine: number;
    newLine: number;
};

const CONTEXT_LINES = 3;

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
            formatUnifiedDiff(
                edit,
                displayPath(edit.path, projectRoot),
            ),
        ),
    ].join("\n");
}

export function formatUnifiedDiff(
    edit: FileEdit,
    filePath: string,
): string {
    const original = edit.original.split(/\r?\n/);
    const updated = edit.updated.split(/\r?\n/);

    const operations = createDiff(original, updated);

    const lines: DiffLine[] = [];
    let oldLine = 1;
    let newLine = 1;

    for (const operation of operations) {
        lines.push({
            ...operation,
            oldLine,
            newLine,
        });

        if (operation.type !== "insert") {
            oldLine += 1;
        }

        if (operation.type !== "delete") {
            newLine += 1;
        }
    }

    const hunks = createHunks(lines);

    return [
        `--- a/${filePath}`,
        `+++ b/${filePath}`,
        ...hunks,
    ].join("\n");
}

function createDiff(
    original: readonly string[],
    updated: readonly string[],
): DiffOperation[] {
    const trace: Map<number, number>[] = [];
    const v = new Map<number, number>([[1, 0]]);
    const max = original.length + updated.length;

    for (let d = 0; d <= max; d += 1) {
        trace.push(new Map(v));

        for (let k = -d; k <= d; k += 2) {
            let x: number;

            if (
                k === -d ||
                (k !== d &&
                    (v.get(k - 1) ?? -1) <
                    (v.get(k + 1) ?? -1))
            ) {
                x = v.get(k + 1) ?? 0;
            } else {
                x = (v.get(k - 1) ?? 0) + 1;
            }

            let y = x - k;

            while (
                x < original.length &&
                y < updated.length &&
                original[x] === updated[y]
            ) {
                x += 1;
                y += 1;
            }

            v.set(k, x);

            if (
                x >= original.length &&
                y >= updated.length
            ) {
                return backtrack(
                    trace,
                    original,
                    updated,
                );
            }
        }
    }

    return [];
}

function backtrack(
    trace: readonly Map<number, number>[],
    original: readonly string[],
    updated: readonly string[],
): DiffOperation[] {
    let x = original.length;
    let y = updated.length;

    const operations: DiffOperation[] = [];

    for (let d = trace.length - 1; d >= 0; d -= 1) {
        const v = trace[d];
        const k = x - y;

        const previousK =
            k === -d ||
            (
                k !== d &&
                (v.get(k - 1) ?? -1) <
                (v.get(k + 1) ?? -1)
            )
                ? k + 1
                : k - 1;

        const previousX = v.get(previousK) ?? 0;
        const previousY = previousX - previousK;

        while (x > previousX && y > previousY) {
            operations.push({
                type: "equal",
                content: original[x - 1],
            });

            x -= 1;
            y -= 1;
        }

        if (d === 0) {
            break;
        }

        if (x === previousX) {
            operations.push({
                type: "insert",
                content: updated[y - 1],
            });

            y -= 1;
        } else {
            operations.push({
                type: "delete",
                content: original[x - 1],
            });

            x -= 1;
        }
    }

    return operations.reverse();
}

function createHunks(
    lines: readonly DiffLine[],
): string[] {
    const changes: number[] = [];

    lines.forEach((line, index) => {
        if (line.type !== "equal") {
            changes.push(index);
        }
    });

    if (changes.length === 0) {
        return [];
    }

    const ranges: { start: number; end: number }[] = [];

    for (const index of changes) {
        const start = Math.max(
            0,
            index - CONTEXT_LINES,
        );

        const end = Math.min(
            lines.length - 1,
            index + CONTEXT_LINES,
        );

        const previous = ranges[ranges.length - 1];

        if (previous && start <= previous.end + 1) {
            previous.end = end;
        } else {
            ranges.push({ start, end });
        }
    }

    return ranges.map(({ start, end }) => {
        const hunk = lines.slice(start, end + 1);

        const oldCount = hunk.filter(
            (line) => line.type !== "insert",
        ).length;

        const newCount = hunk.filter(
            (line) => line.type !== "delete",
        ).length;

        const first = hunk[0];

        const oldStart =
            oldCount === 0
                ? first.oldLine - 1
                : first.oldLine;

        const newStart =
            newCount === 0
                ? first.newLine - 1
                : first.newLine;

        const output = [
            `@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`,
        ];

        for (const line of hunk) {
            const prefix =
                line.type === "insert"
                    ? "+"
                    : line.type === "delete"
                        ? "-"
                        : " ";

            output.push(`${prefix}${line.content}`);
        }

        return output.join("\n");
    });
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

function plural(count: number): string {
    return count === 1 ? "" : "s";
}
