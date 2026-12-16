import path from "node:path";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";

import type { ExecutionContext } from "../../../../core/src/editor/context.js";
import { createMongooseModelExecutor, createMongooseModelOperation } from "./createMongooseModel.js";
import { createForgeEngine } from "../../../../core/src/engine/index.js";
import { mernPlugin } from "../index.js";

function context(): ExecutionContext {
    return {
        projectRoot: "repo",
        resolver: {} as ExecutionContext["resolver"],
        intelligence: { findFile: () => undefined } as unknown as ExecutionContext["intelligence"],
        renameHandlers: {} as ExecutionContext["renameHandlers"],
    };
}

describe("createMongooseModelExecutor", () => {
    it("creates a Mongoose model file", () => {
        const result = createMongooseModelExecutor.execute(
            context(),
            createMongooseModelOperation("User"),
        );

        expect(result).toMatchObject({
            success: true,
            diagnostics: [],
            edits: [expect.objectContaining({
                path: path.resolve("repo", "src", "models", "User.ts"),
                create: true,
            })],
        });
        expect(result.edits[0]?.updated).toContain('model("User", UserSchema)');
    });

    it("rejects non-PascalCase names", () => {
        expect(createMongooseModelExecutor.execute(
            context(),
            createMongooseModelOperation("user"),
        )).toMatchObject({
            success: false,
            diagnostics: ["Model name must be PascalCase: user"],
        });
    });

    it("creates typed schema fields", () => {
        const result = createMongooseModelExecutor.execute(
            context(),
            createMongooseModelOperation(
                "User",
                "email: string required, age?: number, active: boolean, born: date",
            ),
        );

        expect(result.success).toBe(true);
        expect(result.edits[0]?.updated).toContain(
            "email: { type: String, required: true },",
        );
        expect(result.edits[0]?.updated).toContain("age: { type: Number },");
        expect(result.edits[0]?.updated).toContain("active: { type: Boolean },");
        expect(result.edits[0]?.updated).toContain("born: { type: Date },");
    });

    it("rejects contradictory field constraints", () => {
        expect(createMongooseModelExecutor.execute(
            context(),
            createMongooseModelOperation("User", "email?: string required"),
        )).toMatchObject({
            success: false,
            diagnostics: ["Optional model field cannot be required: email"],
        });
    });
    it("is registered by the MERN plugin", async () => {
        const fixtureRoot = path.resolve(
            path.dirname(fileURLToPath(import.meta.url)),
            "../../../../..",
            "tests",
            "fixtures",
            "react-basic",
        );

        const engine = await createForgeEngine(
            fixtureRoot,
            [mernPlugin],
        );

        const result = engine.execute(
            createMongooseModelOperation("User"),
        );

        expect(result.success).toBe(true);
        expect(result.edits).toHaveLength(1);
        expect(result.edits[0]).toMatchObject({
            path: path.resolve(fixtureRoot, "src", "models", "User.ts"),
            create: true,
        });
    });
});
