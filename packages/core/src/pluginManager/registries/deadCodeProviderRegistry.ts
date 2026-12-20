// path: packages\core\src\pluginManager\registries\deadCodeProviderRegistry.ts

import type { DeadCodeProvider } from "../../analyzer/index.js";

export class DeadCodeProviderRegistry {
    private readonly providers: DeadCodeProvider[] = [];

    register(provider: DeadCodeProvider): void {
        if (this.providers.includes(provider)) return;
        this.providers.push(provider);
    }

    getAll(): readonly DeadCodeProvider[] {
        return this.providers;
    }

    clear(): void {
        this.providers.length = 0;
    }
}