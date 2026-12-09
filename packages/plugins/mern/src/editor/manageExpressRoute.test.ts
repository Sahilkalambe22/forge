// path: packages\plugins\mern\src\editor\manageExpressRoute.test.ts



import path from "node:path";
import { describe, expect, it } from "vitest";

import type { ExecutionContext } from "../../../../core/src/editor/context.js";
import type { Operation } from "../../../../core/src/operations/index.js";

import { manageExpressRouteExecutor } from "./manageExpressRoute.js";

const root = path.resolve("repo");
const sourcePath = path.join(root, "src/routes/users.ts");

const entity = {
    id: "route-1",
    type: "route",
    name: "GET:/users",
    method: "GET",
    path: "/users",
    handler: "getUsers",
    file: "src/routes/users.ts",
};

const source = `
import { Router } from "express";

const usersRouter = Router();

usersRouter.get("/users", getUsers);
`;

function createContext(
    content: string,
    destinationFiles: Record<string, string> = {},
): ExecutionContext {
    const node = {
        document: {
            file: { path: sourcePath },
            content,
            imports: [],
        },
        entities: [entity],
    };

    const files = new Map(
        Object.entries(destinationFiles).map(([filePath, fileContent]) => [
            path.resolve(root, filePath),
            {
                document: {
                    file: { path: path.resolve(root, filePath) },
                    content: fileContent,
                    imports: [],
                },
                entities: [],
            },
        ]),
    );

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
            findFile: (filePath: string) => files.get(filePath) ?? null,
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
            type: "express-route",
            ...data,
        },
    };
}

function moveOperation(destination: string): Operation {
    return {
        kind: "move",
        entityId: entity.id,
        data: { destination },
    };
}

function deleteOperation(): Operation {
    return {
        kind: "delete",
        entityId: entity.id,
    };
}

describe("manageExpressRouteExecutor", () => {
    it("supports only Express route updates", () => {
        expect(
            manageExpressRouteExecutor.supports(
                createContext(source),
                updateOperation({ path: "/customers" }),
            ),
        ).toBe(true);

        expect(
        manageExpressRouteExecutor.supports(
            createContext(source),
            {
                kind: "update",
                entityId: entity.id,
                data: { type: "react-component-prop" },
            },
        ),
    ).toBe(false);
    });

    it("updates the route path", () => {
        const result = manageExpressRouteExecutor.execute(
            createContext(source),
            updateOperation({ path: "/customers" }),
        );

        expect(result.success).toBe(true);
        expect(result.edits[0]?.updated).toContain(
            'usersRouter.get("/customers", getUsers)',
        );
    });

    it("updates the HTTP method", () => {
        const result = manageExpressRouteExecutor.execute(
            createContext(source),
            updateOperation({ method: "POST" }),
        );

        expect(result.success).toBe(true);
        expect(result.edits[0]?.updated).toContain(
            'usersRouter.post("/users", getUsers)',
        );
    });

    it("updates the route handler", () => {
        const result = manageExpressRouteExecutor.execute(
            createContext(source),
            updateOperation({ handler: "listUsers" }),
        );

        expect(result.success).toBe(true);
        expect(result.edits[0]?.updated).toContain(
            'usersRouter.get("/users", listUsers)',
        );
    });

    it("updates multiple route properties together", () => {
        const result = manageExpressRouteExecutor.execute(
            createContext(source),
            updateOperation({
                method: "POST",
                path: "/customers",
                handler: "createCustomers",
            }),
        );

        expect(result.success).toBe(true);
        expect(result.edits[0]?.updated).toContain(
            'usersRouter.post("/customers", createCustomers)',
        );
    });

    it("supports app receivers", () => {
        const appSource = `
app.get("/users", getUsers);
`;

        const result = manageExpressRouteExecutor.execute(
            createContext(appSource),
            updateOperation({ path: "/customers" }),
        );

        expect(result.success).toBe(true);
        expect(result.edits[0]?.updated).toContain(
            'app.get("/customers", getUsers)',
        );
    });

    it("supports router receivers", () => {
        const routerSource = `
router.get("/users", getUsers);
`;

        const result = manageExpressRouteExecutor.execute(
            createContext(routerSource),
            updateOperation({ path: "/customers" }),
        );

        expect(result.success).toBe(true);
        expect(result.edits[0]?.updated).toContain(
            'router.get("/customers", getUsers)',
        );
    });

    it("rejects duplicate routes", () => {
        const duplicateSource = `
import { Router } from "express";

const usersRouter = Router();

usersRouter.get("/users", getUsers);
usersRouter.post("/customers", createCustomers);
`;

        const result = manageExpressRouteExecutor.execute(
            createContext(duplicateSource),
            updateOperation({
                method: "POST",
                path: "/customers",
            }),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics).toContain(
            "Route already exists: POST /customers",
        );
    });

    it("rejects unsupported HTTP methods", () => {
        const result = manageExpressRouteExecutor.execute(
            createContext(source),
            updateOperation({ method: "OPTIONS" }),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics[0]).toContain(
            "Unsupported HTTP method",
        );
    });

    it("rejects an empty route path", () => {
        const result = manageExpressRouteExecutor.execute(
            createContext(source),
            updateOperation({ path: " " }),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics).toContain(
            "Route path cannot be empty.",
        );
    });

    it("rejects an invalid handler name", () => {
        const result = manageExpressRouteExecutor.execute(
            createContext(source),
            updateOperation({ handler: "get-users()" }),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics[0]).toContain(
            "Invalid route handler",
        );
    });

    it("rejects an update without changed properties", () => {
        const result = manageExpressRouteExecutor.execute(
            createContext(source),
            updateOperation({
                method: "GET",
                path: "/users",
                handler: "getUsers",
            }),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics).toContain(
            "Route has no changes.",
        );
    });

    it("rejects ambiguous route declarations", () => {
        const ambiguousSource = `
    import { Router } from "express";

    const usersRouter = Router();

    usersRouter.get("/users", getUsers);
    usersRouter.get("/users", getUsers);
    `;

        const result = manageExpressRouteExecutor.execute(
            createContext(ambiguousSource),
            updateOperation({ path: "/customers" }),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics).toContain(
            "Expected one matching route declaration, found 2.",
        );
    });

    it("rejects a route that cannot be found", () => {
        const context = createContext(source);

        context.resolver.resolveEntity = () => null as never;

        const result = manageExpressRouteExecutor.execute(
            context,
            updateOperation({ path: "/customers" }),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics).toContain(
            "Unable to resolve Express route.",
        );
    });
    it("supports Express route deletion", () => {
        expect(
            manageExpressRouteExecutor.supports(
                createContext(source),
                deleteOperation(),
            ),
        ).toBe(true);
    });

    it("deletes only the selected route and preserves other routes", () => {
        const content = `
    import { Router } from "express";

    const usersRouter = Router();

    usersRouter.get("/users", getUsers);
    usersRouter.post("/orders", createOrder);
    `;

        const result = manageExpressRouteExecutor.execute(
            createContext(content),
            deleteOperation(),
        );

        expect(result.success).toBe(true);
        expect(result.edits[0]?.updated).not.toContain(
            'usersRouter.get("/users", getUsers)',
        );
        expect(result.edits[0]?.updated).toContain(
            'usersRouter.post("/orders", createOrder)',
        );
    });

    it("rejects ambiguous route deletion", () => {
        const content = `
        import { Router } from "express";

        const usersRouter = Router();

        usersRouter.get("/users", getUsers);
        usersRouter.get("/users", getUsers);
        `;

        const result = manageExpressRouteExecutor.execute(
            createContext(content),
            deleteOperation(),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics).toContain(
            "Expected one matching route declaration, found 2.",
        );
    });
    it("moves a route to an existing destination router", () => {
    const destination = `
    import { Router } from "express";
    import { getUsers } from "../controllers/users";

    const adminRouter = Router();

    adminRouter.get("/admin", getUsers);
    `;

        const context = createContext(source, {
            "src/routes/admin.ts": destination,
        });

        const result = manageExpressRouteExecutor.execute(
            context,
            moveOperation("src/routes/admin.ts"),
        );

        expect(result.success).toBe(true);
        expect(result.edits).toHaveLength(2);

        expect(result.edits[0]?.updated).not.toContain(
            'usersRouter.get("/users", getUsers)',
        );

        expect(result.edits[1]?.updated).toContain(
            'adminRouter.get("/users", getUsers)',
        );

        expect(result.edits[1]?.updated).toContain(
            'adminRouter.get("/admin", getUsers)',
        );
    });

    it("rejects movement when the destination handler is unavailable", () => {
        const destination = `
    import { Router } from "express";

    const adminRouter = Router();

    adminRouter.get("/admin", listAdmin);
    `;

        const context = createContext(source, {
            "src/routes/admin.ts": destination,
        });

        const result = manageExpressRouteExecutor.execute(
            context,
            moveOperation("src/routes/admin.ts"),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics[0]).toContain(
            "Handler is not available in destination",
        );
    });

    it("rejects movement when the destination already has the route", () => {
        const destination = `
    import { Router } from "express";
    import { getUsers } from "../controllers/users";

    const adminRouter = Router();

    adminRouter.get("/users", getUsers);
    `;

        const context = createContext(source, {
            "src/routes/admin.ts": destination,
        });

        const result = manageExpressRouteExecutor.execute(
            context,
            moveOperation("src/routes/admin.ts"),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics[0]).toContain(
            "Route already exists in destination",
        );
    });

    it("rejects movement when the destination has multiple routers", () => {
        const destination = `
    import { Router } from "express";
    import { getUsers } from "../controllers/users";

    const adminRouter = Router();
    const userRouter = Router();

    adminRouter.get("/admin", getUsers);
    userRouter.get("/users", getUsers);
    `;

        const context = createContext(source, {
            "src/routes/admin.ts": destination,
        });

        const result = manageExpressRouteExecutor.execute(
            context,
            moveOperation("src/routes/admin.ts"),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics[0]).toContain(
            "multiple Express router receivers",
        );
    });
});
