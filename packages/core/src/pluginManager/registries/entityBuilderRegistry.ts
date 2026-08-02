// path: packages\core\src\pluginManager\registries\entityBuilderRegistry.ts

import type { EntityBuilder } from "../../graph/index.js";

export class EntityBuilderRegistry {

    private readonly builders: EntityBuilder[] = [];

    register(
        builder: EntityBuilder,
    ): void {

        if (this.builders.includes(builder)) {
            return;
        }

        this.builders.push(builder);

    }

    getAll(): readonly EntityBuilder[] {
        return this.builders;
    }

    clear(): void {
        this.builders.length = 0;
    }

}