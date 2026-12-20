// path: packages\core\src\analyzer\analyzers\unusedExportAnalyzer.test.ts

import { describe, expect, it } from "vitest";

import { RepositoryGraph } from "../../graph/index.js";
import { RepositoryIntelligence } from "../../intelligence/index.js";
import { createGraphNode } from "../../testing/fixtures.js";
import { Project } from "../../project/index.js";
import { Resolver } from "../../resolver/index.js";

import { UnusedExportAnalyzer } from "./unusedExportAnalyzer.js";

function createAnalyzerContext(
    files: Array<{
        path: string;
        content: string;
    }>,
    entryPoints: string[] = [],
    symbolUsageProviders: Array<{
        isUsed: () => boolean;
    }> = [],
) {
    const graph = new RepositoryGraph("repo");

    for (const file of files) {
        graph.addNode(
            createGraphNode(file.path, {
                content: file.content,
                language: "typescript",
            }),
        );
    }

    const project = new Project({
        root: "repo",
        name: "test",
        packageManager: "npm",
        nodeVersion: "unknown",
        entryPoints,
        configurationFiles: [],
        metadata: {},
    });

    const intelligence = new RepositoryIntelligence(
        graph,
        new Resolver(graph),
        project,
    );

    return {
        intelligence,
        symbolUsageProviders: symbolUsageProviders.map(provider => ({
            isUsed: provider.isUsed,
        })),
        deadCodeProviders: [],
    };
}

describe("UnusedExportAnalyzer", () => {
    it("reports exported symbols with no references", () => {
        const context = createAnalyzerContext([
            {
                path: "src/utils.ts",
                content: `
                    export function formatDate() {}
                `,
            },
        ]);

        const analyzer = new UnusedExportAnalyzer();
        const result = analyzer.analyze(context);

        expect(result.diagnostics).toHaveLength(1);

        expect(result.diagnostics[0]).toMatchObject({
            code: "unused-export",
            severity: "warning",
            message: 'Exported symbol "formatDate" is never referenced.',
            file: "src/utils.ts",
        });
    });

    it("does not report exported symbols that are referenced", () => {
        const context = createAnalyzerContext([
            {
                path: "src/utils.ts",
                content: `
                    export function formatDate() {}
                `,
            },
            {
                path: "src/Home.ts",
                content: `
                    import { formatDate } from "./utils";
                    formatDate();
                `,
            },
        ]);

        const analyzer = new UnusedExportAnalyzer();
        const result = analyzer.analyze(context);

        expect(result.diagnostics).toHaveLength(0);
    });

    it("ignores exports from entry-point files", () => {
        const context = createAnalyzerContext(
            [
                {
                    path: "src/index.ts",
                    content: `
                        export function initializeApp() {}
                    `,
                },
            ],
            ["src/index.ts"],
        );

        const analyzer = new UnusedExportAnalyzer();
        const result = analyzer.analyze(context);

        expect(result.diagnostics).toHaveLength(0);
    });

    it("does not report symbols recognized by usage providers", () => {
        const context = createAnalyzerContext(
            [
                {
                    path: "src/routes.ts",
                    content: `
                        export function dashboardRoute() {}
                    `,
                },
            ],
            [],
            [
                {
                    isUsed: () => true,
                },
            ],
        );

        const analyzer = new UnusedExportAnalyzer();
        const result = analyzer.analyze(context);

        expect(result.diagnostics).toHaveLength(0);
    });
    it("does not report symbols used through barrel re-exports", () => {
        const context = createAnalyzerContext([
            {
                path: "src/utils.ts",
                content: `
                export function formatDate() {}
            `,
            },
            {
                path: "src/index.ts",
                content: `
                export { formatDate } from "./utils";
            `,
            },
            {
                path: "src/Home.ts",
                content: `
                import { formatDate } from "./index";
                formatDate();
            `,
            },
        ]);

        const analyzer = new UnusedExportAnalyzer();
        const result = analyzer.analyze(context);

        expect(result.diagnostics).toHaveLength(0);
    });
    it("reports symbols re-exported through unused barrel files", () => {
        const context = createAnalyzerContext([
            {
                path: "src/utils.ts",
                content: `
                export function formatDate() {}
            `,
            },
            {
                path: "src/index.ts",
                content: `
                export { formatDate } from "./utils";
            `,
            },
        ]);

        const analyzer = new UnusedExportAnalyzer();
        const result = analyzer.analyze(context);

        expect(
            result.diagnostics.some(
                diagnostic =>
                    diagnostic.file === "src/utils.ts" &&
                    diagnostic.message.includes("formatDate"),
            ),
        ).toBe(true);
    });
    it("reports unused default exports", () => {
        const context = createAnalyzerContext([
            {
                path: "src/Dashboard.tsx",
                content: `
                export default function Dashboard() {
                    return null;
                }
            `,
            },
        ]);

        const analyzer = new UnusedExportAnalyzer();
        const result = analyzer.analyze(context);

        expect(result.diagnostics).toHaveLength(1);

        expect(result.diagnostics[0]).toMatchObject({
            code: "unused-export",
            severity: "warning",
            message: 'Exported symbol "Dashboard" is never referenced.',
            file: "src/Dashboard.tsx",
        });
    });
    it("does not report referenced default exports", () => {
        const context = createAnalyzerContext([
            {
                path: "src/Dashboard.tsx",
                content: `
                export default function Dashboard() {
                    return null;
                }
            `,
            },
            {
                path: "src/App.tsx",
                content: `
                import Dashboard from "./Dashboard";

                function App() {
                    return Dashboard();
                }
            `,
            },
        ]);

        const analyzer = new UnusedExportAnalyzer();
        const result = analyzer.analyze(context);

        expect(result.diagnostics).toHaveLength(0);
    });
});
