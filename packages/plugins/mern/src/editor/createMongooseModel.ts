import path from "node:path";

import type { EditResult } from "../../../../core/src/editor/types.js";
import type { ExecutorExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type { CreateOperation, Operation } from "../../../../core/src/operations/index.js";

export interface CreateMongooseModelOperation extends CreateOperation {
    data: { type: "mongoose-model"; name: string; };
}

export function createMongooseModelOperation(name: string): CreateMongooseModelOperation {
    return { kind: "create", data: { type: "mongoose-model", name } };
}

export const createMongooseModelExecutor: ExecutorExtension = {
    supports(operation: Operation): boolean {
        return operation.kind === "create" && operation.data.type === "mongoose-model";
    },

    execute(context, operation): EditResult {
        if (!isCreateMongooseModelOperation(operation)) {
            return failure("Unsupported Mongoose model operation.");
        }

        if (!/^[A-Z][A-Za-z0-9]*$/.test(operation.data.name)) {
            return failure(`Model name must be PascalCase: ${operation.data.name}`);
        }

        const filePath = path.resolve(
            context.projectRoot,
            "src",
            "models",
            `${operation.data.name}.ts`,
        );

        if (context.intelligence.findFile(filePath)) {
            return failure(`Model file already exists: ${filePath}`);
        }

        return {
            success: true,
            edits: [{
                path: filePath,
                original: "",
                updated: modelSource(operation.data.name),
                create: true,
            }],
            diagnostics: [],
        };
    },
};

function isCreateMongooseModelOperation(operation: Operation): operation is CreateMongooseModelOperation {
    return operation.kind === "create" &&
        operation.data.type === "mongoose-model" &&
        typeof operation.data.name === "string";
}

function modelSource(name: string): string {
    return [
        'import { Schema, model } from "mongoose";',
        "",
        `const ${name}Schema = new Schema({}, { timestamps: true });`,
        "",
        `const ${name} = model("${name}", ${name}Schema);`,
        "",
        `export default ${name};`,
        "",
    ].join("\n");
}

function failure(diagnostic: string): EditResult {
    return { success: false, edits: [], diagnostics: [diagnostic] };
}
