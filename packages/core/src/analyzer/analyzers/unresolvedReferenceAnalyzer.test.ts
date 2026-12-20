// path: packages\core\src\analyzer\analyzers\unresolvedReferenceAnalyzer.test.ts

import { describe, expect, it } from "vitest";

import { RepositoryGraph } from "../../graph/index.js";
import { RepositoryIntelligence } from "../../intelligence/index.js";
import { createGraphNode } from "../../testing/fixtures.js";
import { Project } from "../../project/index.js";
import { Resolver } from "../../resolver/index.js";

import { UnresolvedReferenceAnalyzer } from "./unresolvedReferenceAnalyzer.js";

describe("UnresolvedReferenceAnalyzer", () => {
    it("reports imports from missing relative modules", () => {
        const graph = new RepositoryGraph("repo");

        graph.addNode(
            createGraphNode("src/Home.tsx", {
                content: `
                    import { Button } from "./Missing";
                    Button();
                `,
                language: "tsx",
            }),
        );

        const project = new Project({
            root: "repo",
            name: "test",
            packageManager: "npm",
            nodeVersion: "unknown",
            entryPoints: [],
            configurationFiles: [],
            metadata: {},
        });

        const intelligence = new RepositoryIntelligence(
            graph,
            new Resolver(graph),
            project,
        );

        const analyzer = new UnresolvedReferenceAnalyzer();

        const result = analyzer.analyze({
            intelligence,
            symbolUsageProviders: [],
            deadCodeProviders: [],
        });

        expect(result.diagnostics).toHaveLength(1);

        expect(result.diagnostics[0]).toMatchObject({
            code: "unresolved-reference",
            severity: "warning",
            message: 'Reference "Button" could not be resolved.',
            file: "src/Home.tsx",
        });
    });
    it("reports imports of symbols that the target module does not export", () => {
        const graph = new RepositoryGraph("repo");

        graph.addNode(
            createGraphNode("src/utils.ts", {
                content: "export function formatDate() {}",
            }),
        );

        graph.addNode(
            createGraphNode("src/Home.tsx", {
                content: `
                import { calculateTotal } from "./utils";
                calculateTotal();
            `,
                language: "tsx",
            }),
        );

        const project = new Project({
            root: "repo",
            name: "test",
            packageManager: "npm",
            nodeVersion: "unknown",
            entryPoints: [],
            configurationFiles: [],
            metadata: {},
        });

        const intelligence = new RepositoryIntelligence(
            graph,
            new Resolver(graph),
            project,
        );

        const analyzer = new UnresolvedReferenceAnalyzer();

        const result = analyzer.analyze({
            intelligence,
            symbolUsageProviders: [],
            deadCodeProviders: [],
        });

        expect(result.diagnostics).toHaveLength(1);

        expect(result.diagnostics[0]).toMatchObject({
            code: "unresolved-reference",
            severity: "warning",
            message: 'Reference "calculateTotal" could not be resolved.',
            file: "src/Home.tsx",
        });
    });
    it("does not report imports from external packages", () => {
        const graph = new RepositoryGraph("repo");

        graph.addNode(
            createGraphNode("src/Home.tsx", {
                content: `
                import { useState } from "react";
                useState();
            `,
                language: "tsx",
            }),
        );

        const project = new Project({
            root: "repo",
            name: "test",
            packageManager: "npm",
            nodeVersion: "unknown",
            entryPoints: [],
            configurationFiles: [],
            metadata: {},
        });

        const intelligence = new RepositoryIntelligence(
            graph,
            new Resolver(graph),
            project,
        );

        const analyzer = new UnresolvedReferenceAnalyzer();

        const result = analyzer.analyze({
            intelligence,
            symbolUsageProviders: [],
            deadCodeProviders: [],
        });

        expect(result.diagnostics).toHaveLength(0);
    });
    it("does not duplicate diagnostics for repeated use of the same unresolved import", () => {
        const graph = new RepositoryGraph("repo");

        graph.addNode(
            createGraphNode("src/Home.tsx", {
                content: `
                import { Button } from "./Missing";
                Button();
                Button();
                Button();
            `,
                language: "tsx",
            }),
        );

        const project = new Project({
            root: "repo",
            name: "test",
            packageManager: "npm",
            nodeVersion: "unknown",
            entryPoints: [],
            configurationFiles: [],
            metadata: {},
        });

        const intelligence = new RepositoryIntelligence(
            graph,
            new Resolver(graph),
            project,
        );

        const analyzer = new UnresolvedReferenceAnalyzer();

        const result = analyzer.analyze({
            intelligence,
            symbolUsageProviders: [],
            deadCodeProviders: [],
        });

        expect(result.diagnostics).toHaveLength(1);
    });
});