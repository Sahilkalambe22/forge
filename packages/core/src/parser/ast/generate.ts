// path: packages/core/src/parser/ast/generate.ts

import { print } from "recast";
import type { File } from "@babel/types";

export function generateCode(
    ast: File,
    originalSource?: string,
): string {
    const lineTerminator = originalSource
        ? originalSource.includes("\r\n")
            ? "\r\n"
            : "\n"
        : undefined;

    return print(ast, {
        lineTerminator,
    }).code;
}