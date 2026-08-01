// path: packages\plugin\src\registry.ts

import type { ParserCapability } from "../../core/src/parser/index.js";
import type { EntityBuilder } from "../../core/src/graph/index.js";

export class CapabilityRegistry {

    private readonly parsers: ParserCapability[] = [];

    private readonly entityBuilders: EntityBuilder[] = [];

    registerParser(
        parser: ParserCapability,
    ): void {
        this.parsers.push(parser);
    }

    registerEntityBuilder(
        builder: EntityBuilder,
    ): void {
        this.entityBuilders.push(builder);
    }

    getParsers(): readonly ParserCapability[] {
        return this.parsers;
    }

    getEntityBuilders(): readonly EntityBuilder[] {
        return this.entityBuilders;
    }

    clear(): void {
        this.parsers.length = 0;
        this.entityBuilders.length = 0;
    }

}