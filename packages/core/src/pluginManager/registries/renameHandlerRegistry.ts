// path: packages\core\src\pluginManager\registries\renameHandlerRegistry.ts

import type { RenameHandlerExtension } from "../extensions/index.js";

export class RenameHandlerRegistry {

    private readonly handlers = new Map<
        RenameHandlerExtension["type"],
        RenameHandlerExtension["handler"]
    >();

    register(
        extension: RenameHandlerExtension,
    ): void {

        this.handlers.set(
            extension.type,
            extension.handler,
        );

    }

    get(
        type: RenameHandlerExtension["type"],
    ): RenameHandlerExtension["handler"] | undefined {

        return this.handlers.get(type);

    }

    getAll(): readonly RenameHandlerExtension[] {

        return [...this.handlers.entries()].map(
            ([type, handler]) => ({
                type,
                handler,
            }),
        );

    }

    clear(): void {

        this.handlers.clear();

    }

}