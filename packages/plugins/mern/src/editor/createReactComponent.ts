import path from "node:path";

import type { EditResult } from "../../../../core/src/editor/types.js";
import type { ExecutorExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type { CreateOperation, Operation } from "../../../../core/src/operations/index.js";

export interface CreateReactComponentOperation extends CreateOperation {
    data: {
        type: "react-component";
        name: string;
        directory: string;
    };
}

export function createReactComponentOperation(
    name: string,
    directory = "src/components",
): CreateReactComponentOperation {
    return {
        kind: "create",
        data: {
            type: "react-component",
            name,
            directory,
        },
    };
}

export const createReactComponentExecutor: ExecutorExtension = {
    supports(
        operation: Operation,
    ): boolean {
        return isCreateReactComponentOperation(operation);
    },

    execute(context, operation): EditResult {
        if (!isCreateReactComponentOperation(operation)) {
            return failure("Unsupported MERN create operation.");
        }

        const { directory, name } = operation.data;

        if (!isComponentName(name)) {
            return failure(
                `Component name must be PascalCase: ${name}`,
            );
        }

        if (!isProjectDirectory(context.projectRoot, directory)) {
            return failure(
                `Component directory must stay inside the project: ${directory}`,
            );
        }

        const filePath = path.resolve(
            context.projectRoot,
            directory,
            `${name}.tsx`,
        );

        if (context.intelligence.findFile(filePath)) {
            return failure(
                `Component file already exists: ${filePath}`,
            );
        }

        return {
            success: true,
            edits: [{
                path: filePath,
                original: "",
                updated: componentSource(name),
                create: true,
            }],
            diagnostics: [],
        };
    },
};

function isCreateReactComponentOperation(
    operation: Operation,
): operation is CreateReactComponentOperation {
    return operation.kind === "create" &&
        operation.data.type === "react-component" &&
        typeof operation.data.name === "string";
}

function isComponentName(
    name: string,
): boolean {
    return /^[A-Z][A-Za-z0-9]*$/.test(name);
}

function isProjectDirectory(
    projectRoot: string,
    directory: string,
): boolean {
    if (path.isAbsolute(directory)) {
        return false;
    }

    const resolved = path.resolve(projectRoot, directory);
    const relative = path.relative(projectRoot, resolved);

    return relative === "" ||
        (!relative.startsWith(`..${path.sep}`) &&
            relative !== ".." &&
            !path.isAbsolute(relative));
}

function componentSource(
    name: string,
): string {
    return [
        `export default function ${name}() {`,
        `    return <div>${name}</div>;`,
        "}",
        "",
    ].join("\n");
}

function failure(
    diagnostic: string,
): EditResult {
    return {
        success: false,
        edits: [],
        diagnostics: [diagnostic],
    };
}
