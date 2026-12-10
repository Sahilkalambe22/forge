// path: packages\plugins\mern\src\editor\manageMongooseModel.ts


import { print } from "recast";
import traverse from "@babel/traverse";
import * as t from "@babel/types";

import type { EditResult } from "../../../../core/src/editor/types.js";
import type { ExecutorExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type {
    Operation,
    UpdateOperation,
    DeleteOperation,
} from "../../../../core/src/operations/index.js";
import type { MongooseModelEntity } from "../entities/model.js";
import type { ExecutionContext } from "../../../../core/src/editor/index.js";

import { parseBabelAst } from "../../../../core/src/parser/ast/index.js";

interface ModelField {
    name: string;
    type: "string" | "number" | "boolean" | "date";
    required: boolean;
}

interface UpdateMongooseModelOperation extends UpdateOperation {
    data: {
        type: "mongoose-model";
        fields?: string;
        removeFields?: string[];
    };
}

const FIELD_PATTERN =
    /^([a-z][A-Za-z0-9]*)(\?)?:\s*(string|number|boolean|date)(?:\s+(required))?$/;

const FIELD_TYPES = {
    string: "String",
    number: "Number",
    boolean: "Boolean",
    date: "Date",
} as const;

export const manageMongooseModelExecutor: ExecutorExtension = {
    supports(context, operation): boolean {
        if (
            operation.kind !== "update" &&
            operation.kind !== "delete"
        ) {
            return false;
        }

        if (
            operation.kind === "update" &&
            operation.data.type !== "mongoose-model"
        ) {
            return false;
        }

        return context.resolver.resolveEntity(
            operation.entityId,
        )?.entity.type === "model";
    },

    execute(context, operation): EditResult {
        if (operation.kind === "delete") {
            return deleteMongooseModel(context, operation);
        }
        if (!isUpdateOperation(operation)) {
            return failure("Invalid Mongoose model update.");
        }

        const resolved = context.resolver.resolveEntity(
            operation.entityId,
        );

        if (!resolved || resolved.entity.type !== "model") {
            return failure("Unable to resolve Mongoose model.");
        }

        const entity = resolved.entity as MongooseModelEntity;
        const source = resolved.node.document.content;
        const fields = parseFields(operation.data.fields);
        const removals = operation.data.removeFields ?? [];

        if (typeof fields === "string") {
            return failure(fields);
        }

        if (
            !Array.isArray(removals) ||
            removals.some(
                (name) =>
                    typeof name !== "string" ||
                    !/^[a-z][A-Za-z0-9]*$/.test(name),
            )
        ) {
            return failure("Invalid Mongoose field removal.");
        }

        if (new Set(removals).size !== removals.length) {
            return failure("Duplicate field removal requested.");
        }

        if (fields.length === 0 && removals.length === 0) {
            return failure("Mongoose model update has no changes.");
        }

        const updatedNames = new Set(fields.map((field) => field.name));

        if (removals.some((name) => updatedNames.has(name))) {
            return failure(
                "A field cannot be updated and removed in the same operation.",
            );
        }

        let ast: t.File;

        try {
            ast = parseBabelAst(source);
        } catch {
            return failure("Unable to parse Mongoose model source.");
        }

        const schemas: t.ObjectExpression[] = [];

        traverse(ast, {
            VariableDeclarator(variablePath) {
                if (
                    !t.isIdentifier(variablePath.node.id, {
                        name: `${entity.name}Schema`,
                    })
                ) {
                    return;
                }

                const init = variablePath.node.init;

                if (
                    !t.isNewExpression(init) ||
                    !t.isIdentifier(init.callee, { name: "Schema" }) ||
                    !t.isObjectExpression(init.arguments[0])
                ) {
                    return;
                }

                schemas.push(init.arguments[0]);
            },
        });

        if (schemas.length !== 1) {
            return failure(
                `Expected one ${entity.name}Schema declaration, found ${schemas.length}.`,
            );
        }

        const schema = schemas[0]!;
        const existing = new Map<string, t.ObjectProperty>();

        for (const property of schema.properties) {
            if (!t.isObjectProperty(property)) {
                continue;
            }

            const name = getPropertyName(property);

            if (!name) {
                continue;
            }

            if (existing.has(name)) {
                return failure(
                    `Duplicate Mongoose schema field: ${name}`,
                );
            }

            existing.set(name, property);
        }

        for (const name of removals) {
            const property = existing.get(name);

            if (!property) {
                return failure(`Mongoose field does not exist: ${name}`);
            }

            schema.properties.splice(
                schema.properties.indexOf(property),
                1,
            );

            existing.delete(name);
        }

        for (const field of fields) {
            const property = existing.get(field.name);

            if (property) {
                const result = updateFieldProperty(property, field);

                if (!result) {
                    return failure(
                        `Unsupported schema definition for field: ${field.name}`,
                    );
                }
            } else {
                schema.properties.push(createFieldProperty(field));
            }
        }

        return {
            success: true,
            edits: [{
                path: resolved.node.document.file.path,
                original: source,
                updated: print(ast).code,
            }],
            diagnostics: [],
        };
    },
};

function deleteMongooseModel(
    context: ExecutionContext,
    operation: DeleteOperation,
): EditResult {
    const resolved = context.resolver.resolveEntity(
        operation.entityId,
    );

    if (!resolved || resolved.entity.type !== "model") {
        return failure(
            "Unable to resolve Mongoose model for deletion.",
        );
    }

    const entity = resolved.entity as MongooseModelEntity;
    const filePath = resolved.node.document.file.path;

    // Reject deletion when the model has references.
    if (!context.intelligence.entities.isUnused(entity.id)) {
        return failure(
            `Mongoose model is still in use: ${entity.name}`,
        );
    }

    // Reject deletion when another file depends on this file.
    if (!context.intelligence.files.isUnused(filePath)) {
        return failure(
            `Mongoose model file is still in use: ${filePath}`,
        );
    }

    // Do not delete a file containing multiple models.
    const models = resolved.node.entities.filter(
        (item) => item.type === "model",
    );

    if (models.length !== 1) {
        return failure(
            "Mongoose model deletion requires a file with exactly one model.",
        );
    }

    return {
        success: true,
        edits: [{
            path: filePath,
            original: resolved.node.document.content,
            updated: "",
            delete: true,
        }],
        diagnostics: [],
    };
}

function isUpdateOperation(
    operation: Operation,
): operation is UpdateMongooseModelOperation {
    return (
        operation.kind === "update" &&
        operation.data.type === "mongoose-model" &&
        (operation.data.fields === undefined ||
            typeof operation.data.fields === "string") &&
        (operation.data.removeFields === undefined ||
            Array.isArray(operation.data.removeFields))
    );
}

function parseFields(
    source: string | undefined,
): ModelField[] | string {
    if (source === undefined) {
        return [];
    }

    const fields: ModelField[] = [];
    const names = new Set<string>();

    for (const declaration of source.split(",").map((value) => value.trim())) {
        const match = declaration.match(FIELD_PATTERN);

        if (!match) {
            return `Invalid model field: ${declaration}`;
        }

        const name = match[1]!;

        if (names.has(name)) {
            return `Duplicate model field: ${name}`;
        }

        if (match[2] && match[4]) {
            return `Optional model field cannot be required: ${name}`;
        }

        names.add(name);

        fields.push({
            name,
            type: match[3] as ModelField["type"],
            required: match[4] === "required",
        });
    }

    return fields;
}

function getPropertyName(property: t.ObjectProperty): string | null {
    if (property.computed) {
        return null;
    }

    if (t.isIdentifier(property.key)) {
        return property.key.name;
    }

    if (t.isStringLiteral(property.key)) {
        return property.key.value;
    }

    return null;
}

function createFieldProperty(field: ModelField): t.ObjectProperty {
    return t.objectProperty(
        t.identifier(field.name),
        createFieldValue(field),
    );
}

function createFieldValue(field: ModelField): t.ObjectExpression {
    const properties = [
        t.objectProperty(
            t.identifier("type"),
            t.identifier(FIELD_TYPES[field.type]),
        ),
    ];

    if (field.required) {
        properties.push(
            t.objectProperty(
                t.identifier("required"),
                t.booleanLiteral(true),
            ),
        );
    }

    return t.objectExpression(properties);
}

function updateFieldProperty(
    property: t.ObjectProperty,
    field: ModelField,
): boolean {
    if (!t.isObjectExpression(property.value)) {
        return false;
    }

    const typeProperties = property.value.properties.filter(
        (item) =>
            t.isObjectProperty(item) &&
            getPropertyName(item) === "type",
    );

    const requiredProperties = property.value.properties.filter(
        (item) =>
            t.isObjectProperty(item) &&
            getPropertyName(item) === "required",
    );

    if (
        typeProperties.length !== 1 ||
        requiredProperties.length > 1
    ) {
        return false;
    }

    const typeProperty = typeProperties[0];

    if (!t.isObjectProperty(typeProperty)) {
        return false;
    }

    typeProperty.value = t.identifier(FIELD_TYPES[field.type]);

    const requiredProperty = requiredProperties[0];

    if (field.required) {
        if (requiredProperty && t.isObjectProperty(requiredProperty)) {
            requiredProperty.value = t.booleanLiteral(true);
        } else {
            property.value.properties.push(
                t.objectProperty(
                    t.identifier("required"),
                    t.booleanLiteral(true),
                ),
            );
        }
    } else if (requiredProperty) {
        property.value.properties.splice(
            property.value.properties.indexOf(requiredProperty),
            1,
        );
    }

    return true;
}

function failure(diagnostic: string): EditResult {
    return {
        success: false,
        edits: [],
        diagnostics: [diagnostic],
    };
}
