// path: packages\core\src\pluginManager\registries\relationshipBuilderRegistry.ts

import type {
    RelationshipBuilder,
} from "../../graph/index.js";

export class RelationshipBuilderRegistry {

    private readonly builders: RelationshipBuilder[] = [];

    register(
        builder: RelationshipBuilder,
    ): void {

        if (this.builders.includes(builder)) {
            return;
        }

        this.builders.push(builder);

    }



    getAll(): readonly RelationshipBuilder[] {

        return this.builders;

    }

    clear(): void {

        this.builders.length = 0;

    }

}