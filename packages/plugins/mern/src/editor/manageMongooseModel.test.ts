// path: packages\plugins\mern\src\editor\manageMongooseModel.test.ts

import path from "node:path";
import { describe, expect, it } from "vitest";

import type { ExecutionContext } from "../../../../core/src/editor/context.js";
import type { Operation } from "../../../../core/src/operations/index.js";

import { manageMongooseModelExecutor } from "./manageMongooseModel.js";

const root = path.resolve("repo");
const filePath = path.join(root, "src/models/User.ts");

const entity = {
    id: "model-1",
    type: "model",
    name: "User",
    file: "src/models/User.ts",
};

const source = `
import { Schema, model } from "mongoose";

const UserSchema = new Schema({
    email: { type: String, required: true },
    age: { type: Number },
}, { timestamps: true });

const User = model("User", UserSchema);

export default User;
`;

interface TestFileNode {
    document: {
        file: {
            path: string;
            relativePath: string;
        };
        content: string;
        imports: { source: string }[];
        exports?: { source?: string }[];
    };
    entities: Array<{
        id: string;
        type: string;
        name: string;
    }>;
}

interface ContextOptions {
    imports?: { source: string }[];
    resolvedImports?: {
        source: string;
        target: TestFileNode | null;
    }[];
    dependentFiles?: TestFileNode[];
    multipleModels?: boolean;
    isEntryPoint?: boolean;
    additionalEntities?: Array<{
        id: string;
        type: string;
        name: string;
    }>;
}

function createContext(
    content = source,
    options: ContextOptions = {},
): ExecutionContext {
    const node: TestFileNode = {
        document: {
            file: {
                path: filePath,
                relativePath: path.relative(root, filePath),
            },
            content,
            imports: options.imports ?? [],
        },
        entities: [
            entity,
            ...(options.multipleModels
                ? [{ ...entity, id: "model-2", name: "Other" }]
                : []),
            ...(options.additionalEntities ?? []),
        ],
    };

    const files = [
        node,
        ...(options.dependentFiles ?? []),
    ];

    return {
        projectRoot: root,
        resolver: {
            resolveEntity: () => ({
                node,
                entity,
                symbol: null,
            }),
            resolveNode: () => ({
                imports: options.resolvedImports ?? [],
            }),
        } as unknown as ExecutionContext["resolver"],
        intelligence: {
            entities: {
                isUnused: () => true,
            },
            files: {
                isUnused: () => true,
                getAll: () => files,
            },
            findFile: () => undefined,
            entryPoints: {
                has: () => options.isEntryPoint ?? false,
            },
        } as unknown as ExecutionContext["intelligence"],
        renameHandlers: {} as ExecutionContext["renameHandlers"],
    };
}

function updateOperation(
    data: Record<string, unknown>,
): Operation {
    return {
        kind: "update",
        entityId: entity.id,
        data: {
            type: "mongoose-model",
            ...data,
        },
    } as unknown as Operation;
}

function deleteOperation(): Operation {
    return {
        kind: "delete",
        entityId: entity.id,
    } as unknown as Operation;
}

function moveOperation(destination: string): Operation {
    return {
        kind: "move",
        entityId: entity.id,
        data: { destination },
    } as unknown as Operation;
}

describe("manageMongooseModelExecutor", () => {
    describe("update", () => {
        it("updates existing field definitions", () => {
            const result = manageMongooseModelExecutor.execute(
                createContext(),
                updateOperation({
                    fields: "email: string, age: number required",
                }),
            );

            expect(result.success).toBe(true);
            expect(result.edits[0]?.updated).toMatch(
                /email:\s*\{\s*type:\s*String\s*\}/,
            );
            expect(result.edits[0]?.updated).toMatch(
                /age:\s*\{\s*type:\s*Number,\s*required:\s*true\s*\}/,
            );
            expect(result.edits[0]?.updated).toContain(
                "{ timestamps: true }",
            );
        });

        it("adds new fields", () => {
            const result = manageMongooseModelExecutor.execute(
                createContext(),
                updateOperation({
                    fields: "active: boolean required",
                }),
            );

            expect(result.success).toBe(true);
            expect(result.edits[0]?.updated).toMatch(
                /active:\s*\{\s*type:\s*Boolean,\s*required:\s*true\s*\}/,
            );
        });

        it("removes explicitly selected fields", () => {
            const result = manageMongooseModelExecutor.execute(
                createContext(),
                updateOperation({
                    removeFields: ["age"],
                }),
            );

            expect(result.success).toBe(true);
            expect(result.edits[0]?.updated).toContain("email:");
            expect(result.edits[0]?.updated).not.toContain("age:");
        });

        it("rejects removal of an unknown field", () => {
            const result = manageMongooseModelExecutor.execute(
                createContext(),
                updateOperation({
                    removeFields: ["unknown"],
                }),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Mongoose field does not exist: unknown",
            );
        });

        it("rejects updates without changes", () => {
            const result = manageMongooseModelExecutor.execute(
                createContext(),
                updateOperation({}),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Mongoose model update has no changes.",
            );
        });

        it("rejects duplicate schema field declarations", () => {
            const duplicateSource = source.replace(
                "age: { type: Number },",
                "age: { type: Number }, age: { type: String },",
            );

            const result = manageMongooseModelExecutor.execute(
                createContext(duplicateSource),
                updateOperation({
                    fields: "email: string",
                }),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Duplicate Mongoose schema field: age",
            );
        });

        it("rejects duplicate type properties", () => {
            const invalidSource = source.replace(
                "email: { type: String, required: true }",
                "email: { type: String, type: Number, required: true }",
            );

            const result = manageMongooseModelExecutor.execute(
                createContext(invalidSource),
                updateOperation({
                    fields: "email: string",
                }),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Unsupported schema definition for field: email",
            );
        });

        it("rejects duplicate required properties", () => {
            const invalidSource = source.replace(
                "email: { type: String, required: true }",
                "email: { type: String, required: true, required: false }",
            );

            const result = manageMongooseModelExecutor.execute(
                createContext(invalidSource),
                updateOperation({
                    fields: "email: string",
                }),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Unsupported schema definition for field: email",
            );
        });
    });

    describe("delete", () => {
        it("deletes an unused Mongoose model file", () => {
            const result = manageMongooseModelExecutor.execute(
                createContext(),
                deleteOperation(),
            );

            expect(result.success).toBe(true);
            expect(result.edits).toHaveLength(1);
            expect(result.edits[0]?.delete).toBe(true);
            expect(result.edits[0]?.updated).toBe("");
        });

        it("rejects deletion when the model is referenced", () => {
            const context = createContext();

            context.intelligence.entities.isUnused = () => false;

            const result = manageMongooseModelExecutor.execute(
                context,
                deleteOperation(),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Mongoose model is still in use: User",
            );
        });

        it("rejects deletion when the model file is imported elsewhere", () => {
            const context = createContext();

            context.intelligence.files.isUnused = () => false;

            const result = manageMongooseModelExecutor.execute(
                context,
                deleteOperation(),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                `Mongoose model file is still in use: ${filePath}`,
            );
        });

        it("rejects deleting a model from a file containing another entity", () => {
            const context = createContext(source, {
                additionalEntities: [
                    { id: "component-1", type: "component", name: "Card" },
                ],
            });

            const result = manageMongooseModelExecutor.execute(
                context,
                deleteOperation(),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Mongoose model deletion requires a file with exactly one entity.",
            );
        });
    });

    describe("move", () => {
        it("moves a model to another directory", () => {
            const result = manageMongooseModelExecutor.execute(
                createContext(),
                moveOperation("src/models/archive"),
            );

            expect(result.success).toBe(true);
            expect(result.edits).toHaveLength(2);

            const destinationEdit = result.edits.find(
                (edit) => edit.path.endsWith(
                    path.join("archive", "User.ts"),
                ),
            );

            const sourceEdit = result.edits.find(
                (edit) => edit.path === filePath,
            );

            expect(destinationEdit).toBeDefined();
            expect(destinationEdit?.updated).toContain(
                'model("User", UserSchema)',
            );

            expect(sourceEdit?.delete).toBe(true);
        });

        it("updates dependent imports after moving the model", () => {
            const dependentPath = path.join(root, "src/index.ts");

            const dependentSource = `
            import User from "./models/User";

            export default User;
            `;

            const dependentFile: TestFileNode = {
                document: {
                    file: {
                        path: dependentPath,
                        relativePath: path.relative(root, dependentPath),
                    },
                    content: dependentSource,
                    imports: [{ source: "./models/User" }],
                },
                entities: [],
            };

            const context = createContext(source, {
                dependentFiles: [dependentFile],
            });

            const result = manageMongooseModelExecutor.execute(
                context,
                moveOperation("src/models/archive"),
            );

            expect(result.success).toBe(true);

            const dependentEdit = result.edits.find(
                (edit) => edit.path === dependentPath,
            );

            expect(dependentEdit).toBeDefined();
            expect(dependentEdit?.updated).toContain(
                '"./models/archive/User"',
            );
        });

        it("updates dependent re-exports after moving the model", () => {
            const dependentPath = path.join(root, "src/index.ts");

            const dependentSource = `
            export { default as User } from "./models/User";
            `;

            const dependentFile: TestFileNode = {
                document: {
                    file: {
                        path: dependentPath,
                        relativePath: path.relative(root, dependentPath),
                    },
                    content: dependentSource,
                    imports: [],
                    exports: [{ source: "./models/User" }],
                },
                entities: [],
            };

            const context = createContext(source, {
                dependentFiles: [dependentFile],
            });

            const result = manageMongooseModelExecutor.execute(
                context,
                moveOperation("src/models/archive"),
            );

            expect(result.success).toBe(true);

            const dependentEdit = result.edits.find(
                (edit) => edit.path === dependentPath,
            );

            expect(dependentEdit).toBeDefined();
            expect(dependentEdit?.updated).toContain(
                '"./models/archive/User"',
            );
        });

        it("rejects a destination outside the project", () => {
            const result = manageMongooseModelExecutor.execute(
                createContext(),
                moveOperation("../outside"),
            );

            expect(result.success).toBe(false);
        });

        it("rejects an existing destination file", () => {
            const context = createContext();

            context.intelligence.findFile = () =>
                ({}) as never;

            const result = manageMongooseModelExecutor.execute(
                context,
                moveOperation("src/models/archive"),
            );

            expect(result.success).toBe(false);
        });

        it("rejects moving a model from a file containing multiple models", () => {
            const context = createContext(source, {
                multipleModels: true,
            });

            const result = manageMongooseModelExecutor.execute(
                context,
                moveOperation("src/models/archive"),
            );

            expect(result.success).toBe(false);
        });

        it("rejects moving a model from a file containing another entity", () => {
            const context = createContext(source, {
                additionalEntities: [
                    { id: "component-1", type: "component", name: "Card" },
                ],
            });

            const result = manageMongooseModelExecutor.execute(
                context,
                moveOperation("src/models/archive"),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Model move requires a file with exactly one entity.",
            );
        });

        it("rejects moving a model from an entrypoint file", () => {
            const context = createContext(source, {
                isEntryPoint: true,
            });

            const result = manageMongooseModelExecutor.execute(
                context,
                moveOperation("src/models/archive"),
            );

            expect(result.success).toBe(false);
            expect(result.diagnostics).toContain(
                "Cannot move a project entrypoint.",
            );
        });

        it("rejects moving the model to its current directory", () => {
            const result = manageMongooseModelExecutor.execute(
                createContext(),
                moveOperation("src/models"),
            );

            expect(result.success).toBe(false);
        });

        it("rewrites resolved relative imports when moving a model", () => {
            const sourceWithRelativeImport = `
            import { Schema, model } from "mongoose";
            import helper from "./helper";

            const UserSchema = new Schema({
                email: { type: String },
            });

            const User = model("User", UserSchema);
            export default User;
            `;

            const helperPath = path.join(root, "src/models/helper.ts");

            const helperNode: TestFileNode = {
                document: {
                    file: {
                        path: helperPath,
                        relativePath: path.relative(root, helperPath),
                    },
                    content: "export default {};",
                    imports: [],
                },
                entities: [],
            };

            const context = createContext(sourceWithRelativeImport, {
                imports: [{ source: "mongoose" }, { source: "./helper" }],
                resolvedImports: [
                    { source: "./helper", target: helperNode },
                ],
            });

            const result = manageMongooseModelExecutor.execute(
                context,
                moveOperation("src/models/archive"),
            );

            expect(result.success).toBe(true);

            const destinationEdit = result.edits.find(
                (edit) => edit.path.endsWith(
                    path.join("archive", "User.ts"),
                ),
            );

            expect(destinationEdit).toBeDefined();
            expect(destinationEdit?.updated).toContain(
                'import helper from "../helper"',
            );
        });

        it("rejects moving a model when a relative import cannot be resolved", () => {
            const sourceWithRelativeImport = `
                import { Schema, model } from "mongoose";
                import helper from "./missing";

                const UserSchema = new Schema({
                    email: { type: String },
                });

                const User = model("User", UserSchema);
                export default User;
                `;

            const context = createContext(sourceWithRelativeImport, {
                imports: [{ source: "mongoose" }, { source: "./missing" }],
                resolvedImports: [
                    { source: "./missing", target: null },
                ],
            });

            const result = manageMongooseModelExecutor.execute(
                context,
                moveOperation("src/models/archive"),
            );

            expect(result.success).toBe(false);
            expect(result.edits).toHaveLength(0);
            expect(result.diagnostics).toContain(
                "Cannot move model because relative import cannot be resolved: ./missing",
            );
        });

        it("rewrites relative re-exports when moving a model", () => {
            const sourceWithReExport = `
import { Schema, model } from "mongoose";

const UserSchema = new Schema({
    email: { type: String },
});

const User = model("User", UserSchema);
export default User;
export { helper } from "./helper";
`;

            const helperPath = path.join(root, "src/models/helper.ts");

            const helperNode: TestFileNode = {
                document: {
                    file: {
                        path: helperPath,
                        relativePath: path.relative(root, helperPath),
                    },
                    content: "export const helper = {};",
                    imports: [],
                },
                entities: [],
            };

            const context = createContext(sourceWithReExport, {
                dependentFiles: [helperNode],
            });

            const result = manageMongooseModelExecutor.execute(
                context,
                moveOperation("src/models/archive"),
            );

            expect(result.success).toBe(true);

            const destinationEdit = result.edits.find(
                (edit) => edit.path.endsWith(
                    path.join("archive", "User.ts"),
                ),
            );

            expect(destinationEdit?.updated).toContain(
                'export { helper } from "../helper"',
            );
        });

        it("rejects moving a model when a relative re-export cannot be resolved", () => {
            const sourceWithReExport = `
import { Schema, model } from "mongoose";

const UserSchema = new Schema({
    email: { type: String },
});

const User = model("User", UserSchema);
export default User;
export * from "./missing";
`;

            const result = manageMongooseModelExecutor.execute(
                createContext(sourceWithReExport),
                moveOperation("src/models/archive"),
            );

            expect(result.success).toBe(false);
            expect(result.edits).toHaveLength(0);
            expect(result.diagnostics).toContain(
                "Cannot move model because relative re-export cannot be resolved: ./missing",
            );
        });
    });
});
