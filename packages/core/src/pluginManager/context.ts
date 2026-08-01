// path: packages\core\src\pluginManager\context.ts

import type { ParserCapability } from "../parser/index.js";
import type { EntityBuilder } from "../graph/entities/index.js";

export interface PluginContext {

    registerParser(
        parser: ParserCapability,
    ): void;

    registerEntityBuilder(
        builder: EntityBuilder,
    ): void;

}