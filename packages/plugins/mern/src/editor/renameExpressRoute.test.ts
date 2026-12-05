// path: packages\plugins\mern\src\editor\renameExpressRoute.test.ts


import { describe, expect, it } from "vitest";

import type { EntityExecutionContext } from "../../../../core/src/editor/context.js";
import type { RenameOperation } from "../../../../core/src/operations/index.js";
import type { ExpressRouteEntity } from "../entities/route.js";

import { renameExpressRoute } from "./renameExpressRoute.js";

const source = `
import express from "express";

const app = express();

app.get("/users", getUsers);
app.post("/users", createUser);
`;

function createContext(
    content: string,
    overrides: Partial<ExpressRouteEntity> = {},
): EntityExecutionContext {
    const entity: ExpressRouteEntity = {
        id: "src/routes/users.ts#GET:/users",
        type: "route",
        name: "GET:/users",
        method: "GET",
        path: "/users",
        handler: "getUsers",
        file: "src/routes/users.ts",
        ...overrides,
    };

    return {
        entity,
        node: {
            document: {
                content,
                file: {
                    path: "src/routes/users.ts",
                },
            },
        },
        resolver: {} as EntityExecutionContext["resolver"],
        intelligence: {} as EntityExecutionContext["intelligence"],
    } as unknown as EntityExecutionContext;
}

function renameOperation(newName: string): RenameOperation {
    return {
        kind: "rename",
        entityId: "src/routes/users.ts#GET:/users",
        data: { newName },
    };
}

describe("renameExpressRoute", () => {
    it("renames the route path", () => {
        const result = renameExpressRoute(
            createContext(source),
            renameOperation("/customers"),
        );

        expect(result.success).toBe(true);
        expect(result.edits[0]?.updated).toContain(
            'app.get("/customers", getUsers)',
        );
    });

    it("preserves the HTTP method and handler", () => {
        const result = renameExpressRoute(
            createContext(source),
            renameOperation("/customers"),
        );

        expect(result.edits[0]?.updated).toContain(
            'app.get("/customers", getUsers)',
        );
        expect(result.edits[0]?.updated).toContain(
            'app.post("/users", createUser)',
        );
    });

    it("rejects an existing route path for the same method and receiver", () => {
        const content = `
app.get("/users", getUsers);
app.get("/customers", getCustomers);
`;

        const result = renameExpressRoute(
            createContext(content),
            renameOperation("/customers"),
        );

        expect(result).toMatchObject({
            success: false,
            diagnostics: ["Route already exists: GET /customers"],
        });
    });

    it("rejects when the route cannot be found", () => {
        const result = renameExpressRoute(
            createContext(source, { path: "/missing" }),
            renameOperation("/customers"),
        );

        expect(result).toMatchObject({
            success: false,
            diagnostics: ["Expected one matching route declaration, found 0."],
        });
    });

    it("rejects an empty new path", () => {
        const result = renameExpressRoute(
            createContext(source),
            renameOperation(""),
        );

        expect(result).toMatchObject({
            success: false,
            diagnostics: ["Route path cannot be empty."],
        });
    });

    it("rejects when the new path is unchanged", () => {
        const result = renameExpressRoute(
            createContext(source),
            renameOperation("/users"),
        );

        expect(result).toMatchObject({
            success: false,
            diagnostics: ["Route already has this path."],
        });
    });

    it("rejects ambiguous route matches", () => {
        const content = `
app.get("/users", getUsers);
router.get("/users", getUsers);
`;

        const result = renameExpressRoute(
            createContext(content),
            renameOperation("/customers"),
        );

        expect(result).toMatchObject({
            success: false,
            diagnostics: ["Expected one matching route declaration, found 2."],
        });
    });

    it("renames routes created with imported Express Router", () => {
            const routerSource = `
        import { Router } from "express";

        const usersRouter = Router();

        usersRouter.get("/users", getUsers);
        usersRouter.post("/users", createUser);
        `;

            const result = renameExpressRoute(
                createContext(routerSource),
                renameOperation("/customers"),
            );

            expect(result.success).toBe(true);
            expect(result.edits[0]?.updated).toContain(
                'usersRouter.get("/customers", getUsers)',
            );
            expect(result.edits[0]?.updated).toContain(
                'usersRouter.post("/users", createUser)',
            );
        });
});
