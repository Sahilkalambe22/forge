import path from "node:path";

import type { EditResult } from "../../../../core/src/editor/types.js";
import type { ExecutorExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type { CreateOperation, Operation } from "../../../../core/src/operations/index.js";

export interface CreateMongooseModelOperation extends CreateOperation {
    data: { type: "mongoose-model"; name: string; fields?: string; };
}

export function createMongooseModelOperation(
    name: string,
    fields?: string,
): CreateMongooseModelOperation {
    return { kind: "create", data: { type: "mongoose-model", name, fields } };
}

export const createMongooseModelExecutor: ExecutorExtension = {
    supports(_context, operation: Operation): boolean {
        return operation.kind === "create" &&
            operation.data.type === "mongoose-model";
    },

    execute(context, operation): EditResult {
        if (!isCreateMongooseModelOperation(operation)) {
            return failure("Unsupported Mongoose model operation.");
        }

        if (!/^[A-Z][A-Za-z0-9]*$/.test(operation.data.name)) {
            return failure(`Model name must be PascalCase: ${operation.data.name}`);
        }

        const fields = parseFields(operation.data.fields);

        if (typeof fields === "string") {
            return failure(fields);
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
                updated: modelSource(operation.data.name, fields),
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

interface ModelField {
    name: string;
    type: "string" | "number" | "boolean" | "date";
    required: boolean;
}

function parseFields(source: string | undefined): readonly ModelField[] | string {
    if (source === undefined) {
        return [];
    }

    const fields: ModelField[] = [];
    const names = new Set<string>();

    for (const declaration of source.split(",").map((value) => value.trim())) {
        const match = declaration.match(
            /^([a-z][A-Za-z0-9]*)(\?)?:\s*(string|number|boolean|date)(?:\s+(required))?$/,
        );

        if (!match) {
            return `Invalid model field: ${declaration}`;
        }

        if (match[2] && match[4]) {
            return `Optional model field cannot be required: ${match[1]}`;
        }

        if (names.has(match[1])) {
            return `Duplicate model field: ${match[1]}`;
        }

        names.add(match[1]);
        fields.push({
            name: match[1],
            type: match[3] as ModelField["type"],
            required: match[4] === "required",
        });
    }

    return fields;
}

function modelSource(name: string, fields: readonly ModelField[]): string {
    const definition = fields.length === 0
        ? "{}"
        : [
            "{",
            ...fields.map((field) =>
                `    ${field.name}: { type: ${mongooseType(field.type)}${field.required ? ", required: true" : ""} },`,
            ),
            "}",
        ].join("\n");

    return [
        'import { Schema, model } from "mongoose";',
        "",
        `const ${name}Schema = new Schema(${definition}, { timestamps: true });`,
        "",
        `const ${name} = model("${name}", ${name}Schema);`,
        "",
        `export default ${name};`,
        "",
    ].join("\n");
}

function mongooseType(type: ModelField["type"]): string {
    return type === "string" ? "String" :
        type === "number" ? "Number" :
            type === "boolean" ? "Boolean" : "Date";
}

function failure(diagnostic: string): EditResult {
    return { success: false, edits: [], diagnostics: [diagnostic] };
}
