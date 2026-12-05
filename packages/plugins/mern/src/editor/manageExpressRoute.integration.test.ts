// path: packages\plugins\mern\src\editor\manageExpressRoute.integration.test.ts


import {
    mkdir,
    mkdtemp,
    rm,
    writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { createForgeEngine } from "../../../../core/src/engine/index.js";
import { mernPlugin } from "../plugin.js";

describe("Express route update integration", () => {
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

    it("updates an Express route through the complete engine workflow", async () => {
        projectRoot = await mkdtemp(
            path.join(tmpdir(), "forge-update-route-"),
        );

        const routesDirectory = path.join(
            projectRoot,
            "src",
            "routes",
        );

        await mkdir(routesDirectory, { recursive: true });

        await writeFile(
            path.join(projectRoot, "package.json"),
            JSON.stringify({
                name: "forge-update-route-test",
                version: "1.0.0",
                dependencies: {
                    express: "^4.18.0",
                },
            }),
        );

        await writeFile(
            path.join(routesDirectory, "users.ts"),
            [
                'import { Router } from "express";',
                "",
                "const usersRouter = Router();",
                "",
                'usersRouter.get("/users", getUsers);',
                "",
                "export default usersRouter;",
                "",
            ].join("\n"),
        );

        // Build the initial repository.
        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const initialRoutes = engine.intelligence.entities
            .findByType("route");

        expect(initialRoutes).toHaveLength(1);
        expect(initialRoutes[0]).toMatchObject({
            type: "route",
            name: "GET:/users",
            method: "GET",
            path: "/users",
            handler: "getUsers",
        });

        // Plan and execute the update.
        const result = await engine.run({
            intent: "update",
            target: {
                type: "route",
                name: "GET:/users",
            },
            parameters: {
                method: "POST",
                path: "/customers",
            },
        });

        expect(result.success).toBe(true);
        expect(result.operations).toHaveLength(1);

        expect(result.operations[0]).toMatchObject({
            kind: "update",
            data: {
                type: "express-route",
                method: "POST",
                path: "/customers",
            },
        });

        expect(result.edits).toHaveLength(1);
        expect(result.edits[0]?.updated).toContain(
            'usersRouter.post("/customers", getUsers)',
        );

        // Apply the generated edit.
        const applied = await engine.apply(result);

        expect(applied.workspace.applied).toBe(1);

        // Rebuild repository intelligence from the modified files.
        const rebuiltEngine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const updatedRoutes = rebuiltEngine.intelligence.entities
            .findByType("route");

        expect(updatedRoutes).toHaveLength(1);

        expect(updatedRoutes[0]).toMatchObject({
            type: "route",
            name: "POST:/customers",
            method: "POST",
            path: "/customers",
            handler: "getUsers",
        });

        expect(
            updatedRoutes.some(
                route => route.name === "GET:/users",
            ),
        ).toBe(false);
    });
});
