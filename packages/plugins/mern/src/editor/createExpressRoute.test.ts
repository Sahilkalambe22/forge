import path from "node:path";
import { describe, expect, it } from "vitest";

import type { ExecutionContext } from "../../../../core/src/editor/context.js";
import {
    createExpressRouteExecutor,
    createExpressRouteOperation,
} from "./createExpressRoute.js";

function context(): ExecutionContext {
    return {
        projectRoot: "repo",
        resolver: {} as ExecutionContext["resolver"],
        intelligence: {
            findFile: () => undefined,
        } as unknown as ExecutionContext["intelligence"],
        renameHandlers: {} as ExecutionContext["renameHandlers"],
    };
}

describe("createExpressRouteExecutor", () => {
    it("creates a route and controller", () => {
        const result = createExpressRouteExecutor.execute(
            context(),
            createExpressRouteOperation("users"),
        );

        expect(result.success).toBe(true);
        expect(result.edits).toEqual(expect.arrayContaining([
            expect.objectContaining({
                path: path.resolve("repo", "src", "routes", "users.ts"),
                create: true,
            }),
            expect.objectContaining({
                path: path.resolve("repo", "src", "controllers", "usersController.ts"),
                create: true,
            }),
        ]));
        expect(result.edits[1]?.updated).toContain("usersRouter.get");
    });

    it("rejects unsafe route names", () => {
        const result = createExpressRouteExecutor.execute(
            context(),
            createExpressRouteOperation("Users"),
        );

        expect(result).toMatchObject({
            success: false,
            diagnostics: ["Route name must be lowercase kebab-case: Users"],
        });
    });
});
