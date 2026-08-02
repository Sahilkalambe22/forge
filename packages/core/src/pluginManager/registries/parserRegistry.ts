// path: packages\core\src\pluginManager\registries\parserRegistry.ts

import type { ParserCapability } from "../../parser/index.js";

export class ParserRegistry {

    private readonly parsers: ParserCapability[] = [];

    register(
        parser: ParserCapability,
    ): void {

        if (this.parsers.includes(parser)) {
            return;
        }

        this.parsers.push(parser);

    }

    getAll(): readonly ParserCapability[] {
        return this.parsers;
    }

    clear(): void {
        this.parsers.length = 0;
    }

}