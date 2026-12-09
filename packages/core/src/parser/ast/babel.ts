// path: packages/core/src/parser/ast/babel.ts


import { parse } from "@babel/parser";
import type { File } from "@babel/types";
import { parse as recastParse } from "recast";

import type { Document } from "../types.js";

const babelParser = {
    parse(source: string) {
        return parse(source, {
            sourceType: "module",
            plugins: [
                "jsx",
                "typescript",
            ],
            errorRecovery: true,
            allowImportExportEverywhere: false,
            tokens: true,
        });
    },
};

export function parseBabelAst(code: string): File {
    return recastParse(code, {
        parser: babelParser,
    }) as File;
}

export function parseAst(
    document: Document,
): File | null {
    switch (document.language) {
        case "javascript":
        case "typescript":
        case "jsx":
        case "tsx":
            return parseBabelAst(document.content);

        default:
            return null;
    }
}