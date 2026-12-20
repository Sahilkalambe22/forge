// path: packages\core\src\analyzer\analyzers\deadCodeAnalyzer.test.ts

import { describe, expect, it } from "vitest";
import type { RepositoryEntity } from "../../graph/index.js";
import { DeadCodeAnalyzer } from "./deadCodeAnalyzer.js";

import {
    createComponentEntity,
    createGraphNode,
    createRepositoryGraph,
    createRepositoryIntelligence,
} from "../../testing/fixtures.js";

function createAnalyzerContext(
    entities: Array<{
        id: string;
        type: string;
        name: string;
        file: string;
        exported?: boolean;
    }>,
    content = "",
) {
    const file = "src/App.tsx";

    const graph = createRepositoryGraph([
        createGraphNode(file, {
            content,
            language: "typescript",
            entities: entities.map(entity => ({
                id: entity.id,
                type: entity.type,
                name: entity.name,
                file: entity.file,
                ...("exported" in entity
                    ? { exported: entity.exported }
                    : {}),
            })),
        }),
    ]);

    return {
        intelligence: createRepositoryIntelligence(graph),
        symbolUsageProviders: [],
        deadCodeProviders: [
            {
                isCandidate: (entity: RepositoryEntity) =>
                    entity.type === "component" &&
                    "exported" in entity &&
                    entity.exported === false,
            },
        ],
    };
}

describe("DeadCodeAnalyzer", () => {
    it("reports an unused unexported component", () => {
        const component = {
            ...createComponentEntity({
                name: "UnusedWidget",
            }),
            exported: false,
        };

        const context = createAnalyzerContext([component]);

        const result =
            new DeadCodeAnalyzer().analyze(context);

        expect(result.diagnostics).toHaveLength(1);

        expect(result.diagnostics[0]).toMatchObject({
            code: "dead-code",
            severity: "warning",
            message: 'Entity "UnusedWidget" is never referenced.',
            file: component.file,
            entityId: component.id,
        });
    });

    it("does not report a referenced unexported component", () => {
        const component = {
            ...createComponentEntity({
                name: "UsedWidget",
            }),
            exported: false,
        };

        const context = createAnalyzerContext(
            [component],
            `
                function UsedWidget() {}

                function App() {
                    return UsedWidget();
                }
            `,
        );

        const result =
            new DeadCodeAnalyzer().analyze(context);

        expect(result.diagnostics).toHaveLength(0);
    });

    it("does not report an unused exported component", () => {
        const component = {
            ...createComponentEntity({
                name: "ExportedWidget",
            }),
            exported: true,
        };

        const context = createAnalyzerContext([component]);

        const result =
            new DeadCodeAnalyzer().analyze(context);

        expect(result.diagnostics).toHaveLength(0);
    });

    it("does not report unused entities that are not components", () => {
        const context = createAnalyzerContext([
            {
                id: "route:users",
                type: "route",
                name: "users",
                file: "src/App.tsx",
                exported: false,
            },
            {
                id: "model:user",
                type: "model",
                name: "User",
                file: "src/App.tsx",
                exported: false,
            },
        ]);

        const result =
            new DeadCodeAnalyzer().analyze(context);

        expect(result.diagnostics).toHaveLength(0);
    });

    it("reports only unused unexported components", () => {
        const unusedComponent = {
            ...createComponentEntity({
                name: "UnusedWidget",
            }),
            exported: false,
        };

        const exportedComponent = {
            ...createComponentEntity({
                name: "ExportedWidget",
            }),
            exported: true,
        };

        const referencedComponent = {
            ...createComponentEntity({
                name: "UsedWidget",
            }),
            exported: false,
        };

        const context = createAnalyzerContext(
            [
                unusedComponent,
                exportedComponent,
                referencedComponent,
            ],
            `
                function UsedWidget() {}

                function App() {
                    return UsedWidget();
                }
            `,
        );

        const result =
            new DeadCodeAnalyzer().analyze(context);

        expect(result.diagnostics).toHaveLength(1);

        expect(result.diagnostics[0].entityId).toBe(
            unusedComponent.id,
        );
    });
});
