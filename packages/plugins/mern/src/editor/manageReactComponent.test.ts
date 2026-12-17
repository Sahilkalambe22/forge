// path: packages\plugins\mern\src\editor\manageReactComponent.test.ts

import path from "node:path";
import { describe, expect, it } from "vitest";

import type { ExecutionContext } from "../../../../core/src/editor/context.js";
import type { GraphNode } from "../../../../core/src/graph/index.js";
import type { Operation } from "../../../../core/src/operations/index.js";
import { manageReactComponentExecutor } from "./manageReactComponent.js";

const root = path.resolve("repo");
const sourcePath = path.join(root, "src/components/Card.tsx");
const entity = { id: "component-1", type: "component", name: "Card" };

function createNode(
    filePath: string,
    content: string,
    imports: Array<{ source: string }> = [],
    entities = [entity],
): GraphNode {
    return {
        document: {
            file: {
                path: filePath,
                relativePath: path.relative(root, filePath),
            },
            content,
            imports,
        },
        entities,
    } as unknown as GraphNode;
}

function createContext(
    source: GraphNode,
    otherFiles: GraphNode[] = [],
    options: {
        entityUnused?: boolean;
        fileUnused?: boolean;
        destinationExists?: boolean;
        isEntryPoint?: boolean;
        resolvedEntity?: {
            id: string;
            type: string;
            name: string;
        };
        resolvedImports?: Array<{
            source: string;
            target: GraphNode | null;
        }>;
    } = {},
): ExecutionContext {
    const files = [source, ...otherFiles];

    return {
        projectRoot: root,
        resolver: {
            resolveEntity: () => ({
                node: source,
                entity: options.resolvedEntity ?? entity,
                symbol: null,
            }),
            resolveNode: () => ({
                imports: options.resolvedImports ?? [],
            }),
        } as unknown as ExecutionContext["resolver"],
        intelligence: {
            findFile: (filePath: string) =>
                options.destinationExists
                    ? files.find((file) => file.document.file.path === filePath)
                        ?? ({} as GraphNode)
                    : files.find((file) => file.document.file.path === filePath),
            files: {
                getAll: () => files,
                isUnused: () => options.fileUnused ?? true,
            },
            entities: {
                isUnused: () => options.entityUnused ?? true,
            },
            entryPoints: {
                has: () => options.isEntryPoint ?? false,
            },
        } as unknown as ExecutionContext["intelligence"],
        renameHandlers: {} as ExecutionContext["renameHandlers"],
    };
}

function operation(
    kind: "update" | "move" | "delete",
    data: Record<string, unknown> = {},
): Operation {
    return {
        kind,
        entityId: entity.id,
        data,
    } as unknown as Operation;
}

describe("manageReactComponentExecutor", () => {
    describe("supports", () => {
        it("supports moving React components", () => {
            const source = createNode(
                sourcePath,
                "export default function Card() { return <div />; }\n",
            );

            expect(
                manageReactComponentExecutor.supports(
                    createContext(source),
                    operation("move", { destination: "src/ui" }),
                ),
            ).toBe(true);
        });

        it("rejects moving Express routes", () => {
            const source = createNode(sourcePath, "");

            const context = createContext(source, [], {
                resolvedEntity: {
                    id: "route-1",
                    type: "route",
                    name: "GET /users",
                },
            });

            expect(
                manageReactComponentExecutor.supports(
                    context,
                    operation("move"),
                ),
            ).toBe(false);
        });

        it("rejects deleting Express routes", () => {
            const source = createNode(sourcePath, "");

            const context = createContext(source, [], {
                resolvedEntity: {
                    id: "route-1",
                    type: "route",
                    name: "GET /users",
                },
            });

            expect(
                manageReactComponentExecutor.supports(
                    context,
                    operation("delete"),
                ),
            ).toBe(false);
        });
    });

    describe("update", () => {
        it("adds a typed prop to an existing Props interface", () => {
            const source = createNode(
                sourcePath,
                [
                    "interface CardProps {",
                    "    title: string;",
                    "}",
                    "",
                    "export function Card({ title }: CardProps) {",
                    "    return <div>{title}</div>;",
                    "}",
                    "",
                ].join("\n"),
            );

            const result = manageReactComponentExecutor.execute(
                createContext(source),
                operation("update", {
                    type: "react-component-prop",
                    prop: "count?: number",
                }),
            );

            expect(result.success).toBe(true);
            expect(result.edits[0]?.updated).toContain("count?: number;");
            expect(result.edits[0]?.updated).toMatch(/count\s*[,}]/);
        });

        it("creates a Props interface when the component has no props", () => {
            const source = createNode(
                sourcePath,
                "export function Card() { return <div />; }\n",
            );

            const result = manageReactComponentExecutor.execute(
                createContext(source),
                operation("update", {
                    type: "react-component-prop",
                    prop: "title: string",
                }),
            );

            expect(result.success).toBe(true);
            expect(result.edits[0]?.updated).toContain(
                "export interface CardProps",
            );
            expect(result.edits[0]?.updated).toMatch(
                /function Card\s*\(\s*\{\s*title\s*\}\s*:\s*CardProps\s*\)/,
            );
        });

        it("rejects a duplicate prop", () => {
            const source = createNode(
                sourcePath,
                [
                    "interface CardProps {",
                    "    title: string;",
                    "}",
                    "export function Card({ title }: CardProps) {",
                    "    return <div />;",
                    "}",
                ].join("\n"),
            );

            const result = manageReactComponentExecutor.execute(
                createContext(source),
                operation("update", {
                    type: "react-component-prop",
                    prop: "title: string",
                }),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Component prop already exists: title",
            );
        });

        it("rejects unsupported prop types", () => {
            const source = createNode(
                sourcePath,
                "export function Card() { return <div />; }\n",
            );

            const result = manageReactComponentExecutor.execute(
                createContext(source),
                operation("update", {
                    type: "react-component-prop",
                    prop: "data: Record<string, string>",
                }),
            );

            expect(result.success).toBe(false);
            expect(result.edits).toHaveLength(0);
        });
    });

    describe("move", () => {
        it("moves a component and updates importing files", () => {
            const source = createNode(
                sourcePath,
                "export default function Card() { return <div />; }\n",
            );

            const importerPath = path.join(root, "src/App.tsx");
            const importer = createNode(
                importerPath,
                [
                    'import Card from "./components/Card";',
                    "export default function App() { return <Card />; }",
                ].join("\n"),
                [{ source: "./components/Card" }],
                [],
            );

            const result = manageReactComponentExecutor.execute(
                createContext(source, [importer]),
                operation("move", { destination: "src/ui" }),
            );

            expect(result.success).toBe(true);
            expect(result.edits).toHaveLength(3);

            expect(result.edits).toContainEqual(
                expect.objectContaining({
                    path: path.join(root, "src/ui/Card.tsx"),
                    create: true,
                }),
            );

            expect(result.edits).toContainEqual(
                expect.objectContaining({
                    path: sourcePath,
                    delete: true,
                }),
            );

            const importerEdit = result.edits.find(
                (edit) => edit.path === importerPath,
            );

            expect(importerEdit?.updated).toContain(
                'import Card from "./ui/Card";',
            );
        });

        it("updates relative imports inside a component when moving it", () => {
            const source = createNode(
                sourcePath,
                [
                    'import CardHeader from "./CardHeader";',
                    "",
                    "export default function Card() {",
                    "    return <CardHeader />;",
                    "}",
                    "",
                ].join("\n"),
                [{ source: "./CardHeader" }],
            );

            const dependencyPath = path.join(
                root,
                "src/components/CardHeader.tsx",
            );
            const dependency = createNode(
                dependencyPath,
                "export default function CardHeader() { return <header />; }\n",
                [],
                [],
            );

            const result = manageReactComponentExecutor.execute(
                createContext(source, [dependency], {
                    resolvedImports: [{
                        source: "./CardHeader",
                        target: dependency,
                    }],
                }),
                operation("move", { destination: "src/ui" }),
            );

            expect(result.success).toBe(true);

            const movedEdit = result.edits.find(
                (edit) => edit.path === path.join(root, "src/ui/Card.tsx"),
            );

            expect(movedEdit?.updated).toContain(
                'import CardHeader from "../components/CardHeader";',
            );
        });

        it("rejects destinations outside the project", () => {
            const source = createNode(
                sourcePath,
                "export default function Card() { return <div />; }\n",
            );

            const result = manageReactComponentExecutor.execute(
                createContext(source),
                operation("move", { destination: "../outside" }),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics[0]).toContain(
                "Component destination must stay inside the project",
            );
        });

        it("allows destination directories whose names start with two dots", () => {
            const source = createNode(
                sourcePath,
                "export default function Card() { return <div />; }\n",
            );

            const result = manageReactComponentExecutor.execute(
                createContext(source),
                operation("move", { destination: "..ui" }),
            );

            expect(result.success).toBe(true);
            expect(result.edits).toContainEqual(
                expect.objectContaining({
                    path: path.join(root, "..ui", "Card.tsx"),
                    create: true,
                }),
            );
        });

        it("rejects moving a component from a file containing multiple entities", () => {
            const source = createNode(
                sourcePath,
                "export default function Card() { return <div />; }\n",
                [],
                [
                    entity,
                    { id: "model-1", type: "model", name: "User" },
                ],
            );

            const result = manageReactComponentExecutor.execute(
                createContext(source),
                operation("move", { destination: "src/ui" }),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Component move requires a file with exactly one entity.",
            );
        });

        it("rejects moving a component from an entrypoint file", () => {
            const source = createNode(
                sourcePath,
                "export default function Card() { return <div />; }\n",
            );

            const result = manageReactComponentExecutor.execute(
                createContext(source, [], { isEntryPoint: true }),
                operation("move", { destination: "src/ui" }),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Cannot move a project entrypoint.",
            );
        });
    });

    describe("delete", () => {
        it("deletes an unused component file", () => {
            const source = createNode(
                sourcePath,
                "export default function Card() { return <div />; }\n",
            );

            const result = manageReactComponentExecutor.execute(
                createContext(source),
                operation("delete"),
            );

            expect(result.success).toBe(true);
            expect(result.edits).toEqual([{
                path: sourcePath,
                original: source.document.content,
                updated: "",
                delete: true,
            }]);
        });

        it("rejects deleting a component that is still in use", () => {
            const source = createNode(
                sourcePath,
                "export default function Card() { return <div />; }\n",
            );

            const result = manageReactComponentExecutor.execute(
                createContext(source, [], { entityUnused: false }),
                operation("delete"),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Component is still in use: Card",
            );
        });

        it("rejects deleting a component from a file containing multiple entities", () => {
            const source = createNode(
                sourcePath,
                "export default function Card() { return <div />; }\n",
                [],
                [
                    entity,
                    { id: "model-1", type: "model", name: "User" },
                ],
            );

            const result = manageReactComponentExecutor.execute(
                createContext(source),
                operation("delete"),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Component deletion requires a file with exactly one entity.",
            );
        });
    });
});
