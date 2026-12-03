import path from "node:path";
import { describe, expect, it } from "vitest";

import type { ExecutionContext } from "../../../../core/src/editor/context.js";
import { createMongooseModelExecutor, createMongooseModelOperation } from "./createMongooseModel.js";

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
});
