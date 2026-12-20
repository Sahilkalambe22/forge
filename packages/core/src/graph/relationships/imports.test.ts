// path: packages\core\src\graph\relationships\imports.test.ts

import { describe, expect, it } from "vitest";

import { buildImportRelationships } from "./imports.js";
import { DependencyQueries } from "../../intelligence/queries/dependencyQueries.js";
import {
    createGraphNode,
    createRepositoryGraph,
} from "../../testing/fixtures.js";

describe("Import relationships", () => {
    it("discovers all files importing a moved file", () => {
        const source = createGraphNode(
            "src/unused.ts",
            {
                content: "export const value = 42;",
            },
        );

        const home = createGraphNode(
            "src/Home.tsx",
            {
                content: `
                    import { value } from "./unused";
                    export const home = value;
                `,
                language: "tsx",
            },
        );

        const about = createGraphNode(
            "src/About.tsx",
            {
                content: `
                    import { value } from "./unused";
                    export const about = value;
                `,
                language: "tsx",
            },
        );

        const graph = createRepositoryGraph([
            source,
            home,
            about,
        ]);

        buildImportRelationships(graph);

        const dependencies = new DependencyQueries(graph);

        const dependents = dependencies
            .findFileDependents("src/unused.ts")
            .map(node => node.document.file.path)
            .sort();

        expect(dependents).toEqual([
            "src/About.tsx",
            "src/Home.tsx",
        ]);
    });
    it("does not resolve asset imports to same-named source files", () => {
        const navbar = createGraphNode(
            "src/components/Navbar.js",
            {
                content: `
                import "./Navbar.css";

                export default function Navbar() {
                    return null;
                }
            `,
                language: "javascript",
            },
        );

        const graph = createRepositoryGraph([navbar]);

        buildImportRelationships(graph);

        expect(graph.getFileRelationships()).toHaveLength(0);
    });
});
