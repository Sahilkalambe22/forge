// path: packages\core\src\graph\tests\graph.test.ts


import { describe, expect, it } from "vitest";

import { RepositoryGraph } from "../graph.js";
import type {
    GraphNode,
    RepositoryEntity,
} from "../types.js";

function createNode(
    filePath: string,
    entities: RepositoryEntity[],
): GraphNode {
    return {
        document: {
            file: { path: filePath },
        } as GraphNode["document"],
        symbols: {} as GraphNode["symbols"],
        references: {} as GraphNode["references"],
        entities,
    };
}

function createEntity(
    id: string,
    name: string,
    file: string,
): RepositoryEntity {
    return {
        id,
        name,
        file,
        type: "component",
    };
}

describe("RepositoryGraph", () => {
    it("removes a node and all associated relationships", () => {
        const graph = new RepositoryGraph("/project");

        const appEntity = createEntity(
            "app-1",
            "App",
            "src/App.tsx",
        );

        const buttonEntity = createEntity(
            "button-1",
            "Button",
            "src/Button.tsx",
        );

        graph.addNode(
            createNode("src/App.tsx", [appEntity]),
        );

        graph.addNode(
            createNode("src/Button.tsx", [buttonEntity]),
        );

        graph.addRelationship({
            id: "entity-relationship-1",
            type: "uses",
            from: "app-1",
            to: "button-1",
        });

        graph.addFileRelationship({
            id: "file-relationship-1",
            type: "imports",
            source: "src/App.tsx",
            target: "src/Button.tsx",
        });

        graph.addFileRelationship({
            id: "file-relationship-2",
            type: "imports",
            source: "src/Button.tsx",
            target: "src/Other.tsx",
        });

        expect(graph.removeNode("src/App.tsx")).toBe(true);

        expect(graph.hasNode("src/App.tsx")).toBe(false);
        expect(graph.hasNode("src/Button.tsx")).toBe(true);

        expect(graph.findEntityById("app-1")).toBeUndefined();
        expect(graph.findEntityById("button-1")).toEqual(buttonEntity);

        expect(graph.findEntitiesByName("App")).toHaveLength(0);
        expect(graph.findEntitiesByFile("src/App.tsx")).toHaveLength(0);

        expect(graph.findNodeByEntityId("app-1")).toBeUndefined();
        expect(graph.findNodeByEntityId("button-1")).toBeDefined();

        expect(graph.getRelationships()).toHaveLength(0);
        expect(graph.getFileRelationships()).toHaveLength(1);

        expect(
            graph.getFileRelationships()[0].id,
        ).toBe("file-relationship-2");
    });

    it("returns false when removing a missing node", () => {
        const graph = new RepositoryGraph("/project");

        expect(graph.removeNode("src/Missing.tsx")).toBe(false);
    });
});
