// path: packages\plugin\src\context.ts

import type { ParserCapability } from "../../core/src/parser/index.js";
import type { EntityBuilder } from "../../core/src/graph/entities/index.js";

export interface PluginContext {

    registerParser(
        parser: ParserCapability,
    ): void;

    registerEntityBuilder(
        builder: EntityBuilder,
    ): void;

}