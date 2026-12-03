// path: packages\plugins\mern\src\parser\express\visitor.test.ts


import { describe, expect, it } from "vitest";

import { parseBabelAst } from "../../../../../core/src/parser/ast/index.js";
import { visitExpressRoutes } from "./visitor.js";

describe("visitExpressRoutes", () => {
    it("recognizes routes created by Express Router()", () => {
        const ast = parseBabelAst(`
            import { Router } from "express";

            function getUsers() {
                return [];
            }

            const usersRouter = Router();

            usersRouter.get("/", getUsers);
        `);

        expect(visitExpressRoutes(ast)).toEqual([
            {
                method: "GET",
                path: "/",
                handler: "getUsers",
            },
        ]);
    });

    it("continues recognizing app and router receivers", () => {
        const ast = parseBabelAst(`
            app.get("/users", getUsers);
            router.post("/users", createUser);
        `);

        expect(visitExpressRoutes(ast)).toEqual([
            {
                method: "GET",
                path: "/users",
                handler: "getUsers",
            },
            {
                method: "POST",
                path: "/users",
                handler: "createUser",
            },
        ]);
    });

    it("ignores unrelated objects with HTTP-like methods", () => {
        const ast = parseBabelAst(`
            cache.get("/users", getUsers);
            database.post("/users", createUser);
        `);

        expect(visitExpressRoutes(ast)).toEqual([]);
    });

    it("ignores Router() calls not imported from Express", () => {
        const ast = parseBabelAst(`
            import { Router } from "some-other-package";

            const usersRouter = Router();

            usersRouter.get("/", getUsers);
        `);

        expect(visitExpressRoutes(ast)).toEqual([]);
    });
});
