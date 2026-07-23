// path: packages/core/src/parser/ast/generate.ts

import generate from "@babel/generator";
import type { File } from "@babel/types";

export function generateCode(ast: File): string {
    return generate(ast).code;
}