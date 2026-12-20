// path: packages\core\src\pluginManager\registries\symbolUsageProviderRegistry.ts

import type { SymbolUsageProvider } from "../../analyzer/index.js";

export class SymbolUsageProviderRegistry {
    private readonly providers: SymbolUsageProvider[] = [];

    register(provider: SymbolUsageProvider): void {
        if (this.providers.includes(provider)) return;

        this.providers.push(provider);
    }

    getAll(): readonly SymbolUsageProvider[] {
        return this.providers;
    }

    clear(): void {
        this.providers.length = 0;
    }
}