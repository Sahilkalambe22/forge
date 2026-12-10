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

function createContext(content = source): ExecutionContext {
    const node = {
        document: {
            file: { path: filePath },
            content,
            imports: [],
        },
        entities: [entity],
    };

    return {
        projectRoot: root,
        resolver: {
            resolveEntity: () => ({
                node,
                entity,
                symbol: null,
            }),
        } as unknown as ExecutionContext["resolver"],
        intelligence: {
            entities: {
                isUnused: () => true,
            },
            files: {
                isUnused: () => true,
            },
        } as unknown as ExecutionContext["intelligence"],
        renameHandlers: {} as ExecutionContext["renameHandlers"],
    };
}

function updateOperation(data: Record<string, unknown>): Operation {
    return {
        kind: "update",
        entityId: entity.id,
        data: {
            type: "mongoose-model",
            ...data,
        },
    };
}

describe("manageMongooseModelExecutor", () => {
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
    it("deletes an unused Mongoose model file", () => {
        const result = manageMongooseModelExecutor.execute(
            createContext(),
            {
                kind: "delete",
                entityId: entity.id,
            },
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
            {
                kind: "delete",
                entityId: entity.id,
            },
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
            {
                kind: "delete",
                entityId: entity.id,
            },
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics).toContain(
            `Mongoose model file is still in use: ${filePath}`,
        );
    });
});