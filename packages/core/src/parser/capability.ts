// path: packages\core\src\parser\capability.ts

import type { File } from "@babel/types";

export interface ParserCapability<T = unknown> {
    readonly id: string;
    readonly name: string;

    parse(ast: File): T;
}