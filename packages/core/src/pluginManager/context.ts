// path: packages\core\src\pluginManager\context.ts

import type { ParserCapability } from "../parser/index.js";
import type { EntityBuilder } from "../graph/index.js";
import type { Analyzer } from "./extensions/index.js";

export interface PluginContext {

    registerParser(
        parser: ParserCapability,
    ): void;

    registerEntityBuilder(
        builder: EntityBuilder,
    ): void;

    registerAnalyzer(
        analyzer: Analyzer,
    ): void;

}