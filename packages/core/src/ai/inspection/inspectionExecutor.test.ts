// path: packages\core\src\ai\inspection\inspectionExecutor.test.ts

import { describe, expect, it } from "vitest";

import type { AIRepositoryQuery } from "../contracts/response.js";
import { executeInspectionQueries } from "./inspectionExecutor.js";

import {
    createComponentEntity,
    createGraphNode,
    createRepositoryGraph,
    createRepositoryIntelligence,
} from "../../testing/fixtures.js";

describe("executeInspectionQueries", () => {
    function createIntelligence() {
        const app = createGraphNode("src/App.tsx", {
            content: `
                import Home from "./Home";

                export default function App() {
                    return <Home />;
                }
            `,
            entities: [
                createComponentEntity({
                    file: "src/App.tsx",
                    name: "App",
                }),
            ],
        });

        const home = createGraphNode("src/Home.tsx", {
            content: `
                export default function Home() {
                    return <div>Hello</div>;
                }
            `,
            entities: [
                createComponentEntity({
                    file: "src/Home.tsx",
                    name: "Home",
                }),
            ],
        });

        const graph = createRepositoryGraph([app, home]);

        graph.addFileRelationship({
            id: "app-home",
            type: "import",
            source: "src/App.tsx",
            target: "src/Home.tsx",
        });

        return createRepositoryIntelligence(
            graph,
            ["src/App.tsx"],
        );
    }

    it("executes supported repository inspection queries", () => {
        const intelligence = createIntelligence();

        const queries: AIRepositoryQuery[] = [
            {
                kind: "entity_by_name",
                name: "Home",
                entityType: "component",
            },
            {
                kind: "entities_by_type",
                entityType: "component",
            },
            {
                kind: "file_by_path",
                path: "src/App.tsx",
            },
            {
                kind: "file_dependencies",
                path: "src/App.tsx",
            },
            {
                kind: "file_dependents",
                path: "src/Home.tsx",
            },
            {
                kind: "symbol_by_name",
                name: "Home",
            },
            {
                kind: "symbols_by_kind",
                symbolKind: "function",
            },
            {
                kind: "references_by_name",
                name: "Home",
            },
            {
                kind: "references_by_file",
                path: "src/App.tsx",
            },
            {
                kind: "imports_for_file",
                path: "src/App.tsx",
            },
            {
                kind: "exports_for_file",
                path: "src/Home.tsx",
            },
            {
                kind: "entry_points",
            },
        ];

        const results = executeInspectionQueries(
            intelligence,
            queries,
        );

        expect(results).toHaveLength(queries.length);

        const resultFor = (kind: AIRepositoryQuery["kind"]) =>
            results.find(result => result.query.kind === kind);

        expect(resultFor("entity_by_name")?.results[0]).toMatchObject({
            name: "Home",
            type: "component",
            file: "src/Home.tsx",
        });

        expect(resultFor("entities_by_type")?.total).toBe(2);

        expect(resultFor("file_by_path")?.results[0]).toMatchObject({
            path: "src/App.tsx",
            relativePath: "src/App.tsx",
        });

        expect(resultFor("file_dependencies")?.results[0]).toMatchObject({
            path: "src/Home.tsx",
        });

        expect(resultFor("file_dependents")?.results[0]).toMatchObject({
            path: "src/App.tsx",
        });

        expect(resultFor("symbol_by_name")?.results.length).toBeGreaterThan(0);
        expect(resultFor("symbols_by_kind")?.results.length).toBeGreaterThan(0);
        expect(resultFor("references_by_name")?.results.length).toBeGreaterThan(0);
        expect(resultFor("references_by_file")?.results.length).toBeGreaterThan(0);

        expect(resultFor("imports_for_file")?.results[0]).toMatchObject({
            source: "./Home",
        });

        expect(resultFor("exports_for_file")?.results[0]).toMatchObject({
            exported: "default",
        });

        expect(resultFor("entry_points")?.results).toEqual([
            { path: "src/App.tsx" },
        ]);
    });

    it("returns empty results for missing files and unmatched entities", () => {
        const intelligence = createIntelligence();

        const results = executeInspectionQueries(intelligence, [
            {
                kind: "file_by_path",
                path: "src/Missing.tsx",
            },
            {
                kind: "entity_by_name",
                name: "Missing",
                entityType: null,
            },
        ]);

        expect(results[0].results).toEqual([]);
        expect(results[0].total).toBe(0);

        expect(results[1].results).toEqual([]);
        expect(results[1].total).toBe(0);
    });

    it("filters entities by the requested entity type", () => {
        const intelligence = createIntelligence();

        const results = executeInspectionQueries(intelligence, [
            {
                kind: "entity_by_name",
                name: "Home",
                entityType: "model",
            },
        ]);

        expect(results[0].results).toEqual([]);
    });

    it("limits returned results and reports truncation", () => {
        const entities = Array.from(
            { length: 51 },
            (_, index) =>
                createComponentEntity({
                    file: "src/App.tsx",
                    name: `Component${index}`,
                }),
        );

        const node = createGraphNode("src/App.tsx", {
            entities,
        });

        const intelligence = createRepositoryIntelligence(
            createRepositoryGraph([node]),
        );

        const results = executeInspectionQueries(intelligence, [
            {
                kind: "entities_by_type",
                entityType: "component",
            },
        ]);

        expect(results[0].total).toBe(51);
        expect(results[0].results).toHaveLength(50);
        expect(results[0].truncated).toBe(true);
    });

    it("resolves both absolute and relative file paths", () => {
        const absolutePath = "D:/projects/test/src/App.tsx";

        const app = createGraphNode(absolutePath, {
            content: `
            import Home from "./Home";

            export default function App() {
                return <Home />;
            }
        `,
        });

        const home = createGraphNode("D:/projects/test/src/Home.tsx", {
            content: `
            export default function Home() {
                return <div>Hello</div>;
            }
        `,
        });

        // Simulate the real indexer's absolute and relative paths.
        app.document.file.relativePath = "src/App.tsx";
        home.document.file.relativePath = "src/Home.tsx";

        const graph = createRepositoryGraph([app, home]);

        graph.addFileRelationship({
            id: "app-home",
            type: "import",
            source: absolutePath,
            target: "D:/projects/test/src/Home.tsx",
        });

        const intelligence = createRepositoryIntelligence(graph);

        const relativeResults = executeInspectionQueries(intelligence, [
            {
                kind: "file_by_path",
                path: "src/App.tsx",
            },
            {
                kind: "imports_for_file",
                path: "src/App.tsx",
            },
            {
                kind: "file_dependencies",
                path: "src/App.tsx",
            },
        ]);

        const absoluteResults = executeInspectionQueries(intelligence, [
            {
                kind: "file_by_path",
                path: absolutePath,
            },
            {
                kind: "imports_for_file",
                path: absolutePath,
            },
            {
                kind: "file_dependencies",
                path: absolutePath,
            },
        ]);

        expect(relativeResults.map(result => result.results))
            .toEqual(absoluteResults.map(result => result.results));

        expect(relativeResults[0].results[0]).toMatchObject({
            path: absolutePath,
            relativePath: "src/App.tsx",
        });
    });

});
