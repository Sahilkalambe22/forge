// path: packages\plugin\src\capabilities\parser.ts

import type { File } from "@babel/types";

import type { ForgeCapability } from "../capability.js";
import { CapabilityType } from "../capability.js";

export interface ParserCapability<T = unknown>
    extends ForgeCapability {

    readonly type: CapabilityType.Parser;

    parse(ast: File): T;
}