// path: packages\core\src\analyzer\analyzers\unusedFileAnalyzer.test.ts

import { describe, expect, it } from "vitest";

import { RepositoryGraph } from "../../graph/index.js";
import { buildImportRelationships } from "../../graph/relationships/imports.js";
import { RepositoryIntelligence } from "../../intelligence/index.js";
import { createGraphNode } from "../../testing/fixtures.js";
import { Project } from "../../project/index.js";
import { Resolver } from "../../resolver/index.js";

import { UnusedFileAnalyzer } from "./unusedFileAnalyzer.js";

function createAnalyzerContext(
    files: Array<{
        path: string;
        content: string;
    }>,
    entryPoints: string[] = [],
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

    buildImportRelationships(graph);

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
        symbolUsageProviders: [],
        deadCodeProviders: [],
    };
}

describe("UnusedFileAnalyzer", () => {
    it("reports files that are never imported", () => {
        const context = createAnalyzerContext([
            {
                path: "src/utils.ts",
                content: `
                    export function formatDate() {}
                `,
            },
        ]);

        const result = new UnusedFileAnalyzer().analyze(context);

        expect(result.diagnostics).toHaveLength(1);

        expect(result.diagnostics[0]).toMatchObject({
            code: "unused-file",
            severity: "warning",
            message: "File is never imported.",
            file: "src/utils.ts",
        });
    });

    it("does not report statically imported files", () => {
        const context = createAnalyzerContext([
            {
                path: "src/utils.ts",
                content: `
                    export function formatDate() {}
                `,
            },
            {
                path: "src/App.ts",
                content: `
                    import { formatDate } from "./utils";
                    formatDate();
                `,
            },
        ]);

        const result = new UnusedFileAnalyzer().analyze(context);

        expect(
            result.diagnostics.some(
                diagnostic => diagnostic.file === "src/utils.ts",
            ),
        ).toBe(false);
    });

    it("does not report files loaded through dynamic imports", () => {
        const context = createAnalyzerContext([
            {
                path: "src/Lazy.ts",
                content: `
                    export default function Lazy() {}
                `,
            },
            {
                path: "src/App.ts",
                content: `
                    const loadLazy = () => import("./Lazy");
                `,
            },
        ]);

        const result = new UnusedFileAnalyzer().analyze(context);

        expect(
            result.diagnostics.some(
                diagnostic => diagnostic.file === "src/Lazy.ts",
            ),
        ).toBe(false);
    });

    it("does not report files loaded through CommonJS require", () => {
        const context = createAnalyzerContext([
            {
                path: "src/utils.ts",
                content: `
                    export function formatDate() {}
                `,
            },
            {
                path: "src/App.ts",
                content: `
                    const utils = require("./utils");
                    utils.formatDate();
                `,
            },
        ]);

        const result = new UnusedFileAnalyzer().analyze(context);

        expect(
            result.diagnostics.some(
                diagnostic => diagnostic.file === "src/utils.ts",
            ),
        ).toBe(false);
    });

    it("does not report entry-point files", () => {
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

        const result = new UnusedFileAnalyzer().analyze(context);

        expect(result.diagnostics).toHaveLength(0);
    });

    it("does not report files referenced by side-effect imports", () => {
        const context = createAnalyzerContext([
            {
                path: "src/setup.ts",
                content: `
                    console.log("Application setup");
                `,
            },
            {
                path: "src/App.ts",
                content: `
                    import "./setup";
                `,
            },
        ]);

        const result = new UnusedFileAnalyzer().analyze(context);

        expect(
            result.diagnostics.some(
                diagnostic => diagnostic.file === "src/setup.ts",
            ),
        ).toBe(false);
    });

    it("resolves imports from nested directories", () => {
        const context = createAnalyzerContext([
            {
                path: "src/features/Widget.ts",
                content: `
                    export function Widget() {}
                `,
            },
            {
                path: "src/App.ts",
                content: `
                    import { Widget } from "./features/Widget";
                    Widget();
                `,
            },
        ]);

        const result = new UnusedFileAnalyzer().analyze(context);

        expect(
            result.diagnostics.some(
                diagnostic =>
                    diagnostic.file === "src/features/Widget.ts",
            ),
        ).toBe(false);
    });

    it("resolves directory imports through index files", () => {
        const context = createAnalyzerContext([
            {
                path: "src/features/index.ts",
                content: `
                    export function initializeFeature() {}
                `,
            },
            {
                path: "src/App.ts",
                content: `
                    import { initializeFeature } from "./features";
                    initializeFeature();
                `,
            },
        ]);

        const result = new UnusedFileAnalyzer().analyze(context);

        expect(
            result.diagnostics.some(
                diagnostic =>
                    diagnostic.file === "src/features/index.ts",
            ),
        ).toBe(false);
    });

    it("does not report files imported by multiple files", () => {
        const context = createAnalyzerContext([
            {
                path: "src/utils.ts",
                content: `
                    export function formatDate() {}
                `,
            },
            {
                path: "src/App.ts",
                content: `
                    import { formatDate } from "./utils";
                    formatDate();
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

        const result = new UnusedFileAnalyzer().analyze(context);

        expect(
            result.diagnostics.some(
                diagnostic => diagnostic.file === "src/utils.ts",
            ),
        ).toBe(false);
    });

    it("does not report nested package entry-point files", () => {
        const context = createAnalyzerContext(
            [
                {
                    path: "packages/api/src/main.ts",
                    content: `
                        export function startServer() {}
                    `,
                },
            ],
            ["packages/api/src/main.ts"],
        );

        const result = new UnusedFileAnalyzer().analyze(context);

        expect(result.diagnostics).toHaveLength(0);
    });
});
