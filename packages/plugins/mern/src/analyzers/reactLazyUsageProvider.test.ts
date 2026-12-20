
// path: packages\plugins\mern\src\analyzers\reactLazyUsageProvider.test.ts

import { describe, expect, it, vi } from "vitest";

import type { AnalyzerContext } from "../../../../core/src/analyzer/index.js";
import type { CodeSymbol } from "../../../../core/src/symbols/index.js";

import { reactLazyUsageProvider } from "./reactLazyUsageProvider.js";
import {
    AnalyzerRunner,
    UnusedExportAnalyzer,
} from "../../../../core/src/analyzer/index.js";

import {
    ExtensionRegistry,
    PluginManager,
} from "../../../../core/src/pluginManager/index.js";
import { reactDeadCodeProvider } from "./reactDeadCodeProvider.js";

import { mernPlugin } from "../plugin.js";

function createSymbol(
    id: string,
    defaultExport: boolean,
): CodeSymbol {
    return {
        id,
        name: "Home",
        kind: "function",
        exported: true,
        defaultExport,
        location: {} as CodeSymbol["location"],
    };
}

function createContext(options?: {
    lazyImports?: string[];
    dependencies?: Array<{
        path: string;
    }>;
    targetSymbols?: CodeSymbol[];
}) {
    const lazyDocument = {
        file: {
            path: "/project/src/App.js",
        },
        metadata: {
            react: {
                components: [],
                lazyImports: options?.lazyImports ?? [],
            },
        },
    };

    const dependencies = (options?.dependencies ?? []).map(
        dependency => ({
            document: {
                file: {
                    path: dependency.path,
                },
            },
        }),
    );

    const context = {
        intelligence: {
            documents: {
                getAll: vi.fn(() => [lazyDocument]),
            },
            dependencies: {
                findFileDependencies: vi.fn(() => dependencies),
            },
            symbols: {
                findByFile: vi.fn(() => options?.targetSymbols ?? []),
            },
        },
    };

    return context as unknown as AnalyzerContext;
}

describe("React lazy usage provider", () => {
    it("marks a lazy-loaded default export as used", () => {
        const symbol = createSymbol("home-1", true);

        const context = createContext({
            lazyImports: ["./pages/Home"],
            dependencies: [
                {
                    path: "/project/src/pages/Home.js",
                },
            ],
            targetSymbols: [symbol],
        });

        expect(
            reactLazyUsageProvider.isUsed(symbol, context),
        ).toBe(true);
    });

    it("does not mark a named export as used", () => {
        const symbol = createSymbol("home-1", false);

        const context = createContext({
            lazyImports: ["./pages/Home"],
            dependencies: [
                {
                    path: "/project/src/pages/Home.js",
                },
            ],
            targetSymbols: [symbol],
        });

        expect(
            reactLazyUsageProvider.isUsed(symbol, context),
        ).toBe(false);
    });

    it("ignores modules that are not React lazy imports", () => {
        const symbol = createSymbol("home-1", true);

        const context = createContext({
            lazyImports: [],
            dependencies: [
                {
                    path: "/project/src/pages/Home.js",
                },
            ],
            targetSymbols: [symbol],
        });

        expect(
            reactLazyUsageProvider.isUsed(symbol, context),
        ).toBe(false);
    });

    it("ignores lazy imports without a matching dependency", () => {
        const symbol = createSymbol("home-1", true);

        const context = createContext({
            lazyImports: ["./pages/Home"],
            dependencies: [],
            targetSymbols: [symbol],
        });

        expect(
            reactLazyUsageProvider.isUsed(symbol, context),
        ).toBe(false);
    });

    it("integrates React lazy usage with the unused export analyzer", async () => {
        const registry = new ExtensionRegistry();
        const manager = new PluginManager(registry);

        manager.register(mernPlugin);
        await manager.activate();

        try {
            expect(
                registry.deadCodeProviders.getAll(),
            ).toContain(reactDeadCodeProvider);

            expect(
                registry.symbolUsageProviders.getAll(),
            ).toHaveLength(1);

            const symbol = createSymbol("home-1", true);

            const intelligence = {
                files: {
                    getAll: vi.fn(() => [
                        {
                            document: {
                                file: {
                                    path: "/project/src/pages/Home.js",
                                    relativePath: "src/pages/Home.js",
                                },
                            },
                        },
                    ]),
                },
                entryPoints: {
                    has: vi.fn(() => false),
                },
                symbols: {
                    findByFile: vi.fn(() => [symbol]),
                },
                references: {
                    findBySymbol: vi.fn(() => []),
                },
                documents: {
                    getAll: vi.fn(() => [
                        {
                            file: {
                                path: "/project/src/App.js",
                            },
                            metadata: {
                                react: {
                                    components: [],
                                    lazyImports: ["./pages/Home"],
                                },
                            },
                        },
                    ]),
                },
                dependencies: {
                    findFileDependencies: vi.fn(() => [
                        {
                            document: {
                                file: {
                                    path: "/project/src/pages/Home.js",
                                },
                            },
                        },
                    ]),
                },
            };

            const runner = new AnalyzerRunner(
                [new UnusedExportAnalyzer()],
                registry.symbolUsageProviders.getAll(),
            );

            const result = await runner.run({
                intelligence: intelligence as never,
            });

            expect(result.diagnostics).toHaveLength(0);
        } finally {
            await manager.deactivate();
        }
    });
});
