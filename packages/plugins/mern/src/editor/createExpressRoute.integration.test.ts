// path: packages\plugins\mern\src\parser\express\createExpressRoute.integration.test.ts


import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createForgeEngine } from "../../../../core/src/engine/index.js";
import { mernPlugin } from "../plugin.js";

describe("Express route creation integration", () => {
    let projectRoot: string | undefined;

    afterEach(async () => {
        if (projectRoot) {
            await rm(projectRoot, {
                recursive: true,
                force: true,
            });

            projectRoot = undefined;
        }
    });

    it("creates a route that Forge can discover", async () => {
        projectRoot = await mkdtemp(
            path.join(tmpdir(), "forge-create-route-"),
        );

        const { writeFile } = await import("node:fs/promises");

        await writeFile(
            path.join(projectRoot, "package.json"),
            JSON.stringify({
                name: "forge-create-route-test",
                version: "1.0.0",
                dependencies: {
                    express: "^4.18.0",
                },
            }),
        );

        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const result = await engine.run({
            intent: "create",
            target: {
                type: "route",
                name: "users",
            },
        });

        expect(result.success).toBe(true);
        expect(result.edits).toHaveLength(2);

        const applied = await engine.apply(result);

        expect(applied.workspace.applied).toBe(2);

        const rebuiltEngine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const routes = rebuiltEngine.intelligence.entities
            .findByType("route");

        expect(routes).toHaveLength(1);
        expect(routes[0]).toMatchObject({
            type: "route",
            method: "GET",
            path: "/",
            handler: "getUsers",
        });
    });
});
