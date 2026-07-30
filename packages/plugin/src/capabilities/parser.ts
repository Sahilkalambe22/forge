// path: packages\plugin\src\capabilities\parser.ts

import type { File } from "@babel/types";

import type { ParsedDocument } from "../../../core/src/parser/index.js";

import type { ForgeCapability } from "../capability.js";
import { CapabilityType } from "../capability.js";

export interface ParserCapability extends ForgeCapability {

    readonly type: CapabilityType.Parser;

    parse(
        ast: File,
        document: ParsedDocument,
    ): void;

}