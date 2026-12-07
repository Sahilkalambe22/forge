// path: packages\plugins\mern\src\editor\createExpressRoute.ts

import path from "node:path";

import type { EditResult } from "../../../../core/src/editor/types.js";
import type { ExecutorExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type { CreateOperation, Operation } from "../../../../core/src/operations/index.js";

export interface CreateExpressRouteOperation extends CreateOperation {
    data: {
        type: "express-route";
        name: string;
    };
}

export function createExpressRouteOperation(
    name: string,
): CreateExpressRouteOperation {
    return {
        kind: "create",
        data: {
            type: "express-route",
            name,
        },
    };
}

export const createExpressRouteExecutor: ExecutorExtension = {
    supports(_context, operation: Operation): boolean {
        return operation.kind === "create" &&
            operation.data.type === "express-route";
    },

    execute(context, operation): EditResult {
        if (!isCreateExpressRouteOperation(operation)) {
            return failure("Unsupported Express route operation.");
        }

        if (!/^[a-z][a-z0-9-]*$/.test(operation.data.name)) {
            return failure(`Route name must be lowercase kebab-case: ${operation.data.name}`);
        }

        const routePath = path.resolve(
            context.projectRoot,
            "src",
            "routes",
            `${operation.data.name}.ts`,
        );
        const controllerPath = path.resolve(
            context.projectRoot,
            "src",
            "controllers",
            `${operation.data.name}Controller.ts`,
        );

        if (context.intelligence.findFile(routePath) ||
            context.intelligence.findFile(controllerPath)) {
            return failure(`Route or controller already exists: ${operation.data.name}`);
        }

        const handler = `get${pascalCase(operation.data.name)}`;
        const router = `${camelCase(operation.data.name)}Router`;

        return {
            success: true,
            edits: [{
                path: controllerPath,
                original: "",
                updated: controllerSource(handler),
                create: true,
            }, {
                path: routePath,
                original: "",
                updated: routeSource(router, handler, operation.data.name),
                create: true,
            }],
            diagnostics: [],
        };
    },
};

function isCreateExpressRouteOperation(
    operation: Operation,
): operation is CreateExpressRouteOperation {
    return operation.kind === "create" &&
        operation.data.type === "express-route" &&
        typeof operation.data.name === "string";
}

function controllerSource(handler: string): string {
    return [
        'import type { Request, Response } from "express";',
        "",
        `export function ${handler}(_request: Request, response: Response) {`,
        "    response.json([]);",
        "}",
        "",
    ].join("\n");
}

function routeSource(router: string, handler: string, name: string): string {
    return [
        'import { Router } from "express";',
        `import { ${handler} } from "../controllers/${name}Controller";`,
        "",
        `const ${router} = Router();`,
        "",
        `${router}.get("/", ${handler});`,
        "",
        `export default ${router};`,
        "",
    ].join("\n");
}

function pascalCase(name: string): string {
    return name.split("-").map(
        (part) => part[0].toUpperCase() + part.slice(1),
    ).join("");
}

function camelCase(name: string): string {
    const value = pascalCase(name);
    return value[0].toLowerCase() + value.slice(1);
}

function failure(diagnostic: string): EditResult {
    return { success: false, edits: [], diagnostics: [diagnostic] };
}
