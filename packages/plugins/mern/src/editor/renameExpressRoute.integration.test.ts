// path: packages\plugins\mern\src\editor\renameExpressRoute.integration.test.ts

import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { createForgeEngine } from "../../../../core/src/engine/index.js";
import { mernPlugin } from "../plugin.js";

describe("Express route rename integration", () => {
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

    it("renames a route through the engine pipeline", async () => {
        projectRoot = await mkdtemp(
            path.join(tmpdir(), "forge-route-test-"),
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
                name: "forge-route-test",
                version: "1.0.0",
                dependencies: {
                    express: "^4.18.0",
                },
            }),
        );

        await writeFile(
            path.join(routesDirectory, "users.js"),
            [
                "function getUsers() {",
                "    return [];",
                "}",
                "",
                'router.get("/users", getUsers);',
            ].join("\n"),
        );

        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const result = await engine.run({
            intent: "rename",
            target: {
                type: "route",
                name: "GET:/users",
            },
            parameters: {
                newName: "/customers",
            },
        });

        expect(
            result.success,
            result.diagnostics.join("\n"),
        ).toBe(true);
        expect(result.operations).toHaveLength(1);
        expect(result.edits).toHaveLength(1);
        expect(result.diagnostics).toHaveLength(0);

        const updated = result.edits[0]?.updated;

        expect(updated).toContain(
            'router.get("/customers", getUsers)',
        );

        expect(updated).not.toContain(
            'router.get("/users", getUsers)',
        );
    });

    it("renames a route created with imported Express Router", async () => {
        projectRoot = await mkdtemp(
            path.join(tmpdir(), "forge-router-rename-test-"),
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
                name: "forge-router-rename-test",
                version: "1.0.0",
                dependencies: {
                    express: "^4.18.0",
                },
            }),
        );

        await writeFile(
            path.join(routesDirectory, "users.js"),
            [
                'import { Router } from "express";',
                "",
                "const usersRouter = Router();",
                "",
                "function getUsers() {",
                "    return [];",
                "}",
                "",
                'usersRouter.get("/users", getUsers);',
            ].join("\n"),
        );

        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const result = await engine.run({
            intent: "rename",
            target: {
                type: "route",
                name: "GET:/users",
            },
            parameters: {
                newName: "/customers",
            },
        });

        expect(
            result.success,
            result.diagnostics.join("\n"),
        ).toBe(true);
        expect(result.edits).toHaveLength(1);

        expect(result.edits[0]?.updated).toContain(
            'usersRouter.get("/customers", getUsers)',
        );

        const applied = await engine.apply(result);

        expect(applied.workspace.applied).toBe(1);

        const rebuiltEngine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const routes = rebuiltEngine.intelligence.entities.findByType(
            "route",
        );

        expect(routes).toHaveLength(1);

        expect(routes[0]).toMatchObject({
            method: "GET",
            path: "/customers",
            handler: "getUsers",
        });
    });
});
