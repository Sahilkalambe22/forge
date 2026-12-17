// path: packages\plugins\mern\src\editor\manageMongooseModel.ts

// path: packages\plugins\mern\src\editor\manageMongooseModel.ts

import path from "node:path";
import { parse, print } from "recast";
import traverse from "@babel/traverse";
import * as t from "@babel/types";

import type { EditResult } from "../../../../core/src/editor/types.js";
import type { ExecutorExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type {
    Operation,
    UpdateOperation,
    DeleteOperation,
    MoveOperation,
} from "../../../../core/src/operations/index.js";
import type { MongooseModelEntity } from "../entities/model.js";
import type { ExecutionContext } from "../../../../core/src/editor/index.js";
import { importSpecifier, resolvesTo } from "./modulePath.js";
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
            operation.kind !== "delete" &&
            operation.kind !== "move"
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
        if (operation.kind === "move") {
            return moveMongooseModel(context, operation);
        }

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

function moveMongooseModel(
    context: ExecutionContext,
    operation: MoveOperation,
): EditResult {
    const resolved = context.resolver.resolveEntity(
        operation.entityId,
    );

    if (!resolved || resolved.entity.type !== "model") {
        return failure("Unable to resolve Mongoose model for move.");
    }

    const sourcePath = resolved.node.document.file.path;

    if (!isProjectDirectory(context.projectRoot, operation.data.destination)) {
        return failure(
            `Model destination must stay inside the project: ${operation.data.destination}`,
        );
    }

    if (resolved.node.entities.length !== 1) {
        return failure(
            "Model move requires a file with exactly one entity.",
        );
    }

    if (
        context.intelligence.entryPoints.has(
            resolved.node.document.file.relativePath,
        )
    ) {
        return failure("Cannot move a project entrypoint.");
    }

    const destinationPath = path.resolve(
        context.projectRoot,
        operation.data.destination,
        path.basename(sourcePath),
    );

    if (sourcePath === destinationPath) {
        return failure("Model is already in that destination.");
    }

    if (context.intelligence.findFile(destinationPath)) {
        return failure(
            `Model destination already exists: ${destinationPath}`,
        );
    }

    // Resolve and rewrite the model's existing relative imports.
    let movedAst: t.File;

    try {
        movedAst = sourceForRecast(
            resolved.node.document.content,
        );
    } catch {
        return failure("Unable to parse Mongoose model source.");
    }

    const resolvedImports =
        context.resolver.resolveNode(resolved.node).imports;

    const files = context.intelligence.files.getAll();

    for (const statement of movedAst.program.body) {
        const moduleSource =
            t.isImportDeclaration(statement) ||
                t.isExportAllDeclaration(statement) ||
                t.isExportNamedDeclaration(statement)
                ? statement.source
                : null;

        if (!moduleSource || !moduleSource.value.startsWith(".")) {
            continue;
        }

        const source = moduleSource.value;

        const target = t.isImportDeclaration(statement)
            ? resolvedImports.find(
                (item) => item.source === source,
            )?.target
            : files.find(
                (node) => resolvesTo(
                    source,
                    sourcePath,
                    node.document.file.path,
                ),
            );

        if (!target) {
            const kind = t.isImportDeclaration(statement)
                ? "import"
                : "re-export";

            return failure(
                `Cannot move model because relative ${kind} cannot be resolved: ${source}`,
            );
        }

        moduleSource.value = importSpecifier(
            destinationPath,
            target.document.file.path,
        );
    }

    const movedContent = print(movedAst).code;
    const edits: EditResult["edits"] = [];

    for (const node of context.intelligence.files.getAll()) {
        if (node.document.file.path === sourcePath) {
            continue;
        }

        const hasMatchingImport = node.document.imports.some(
            (item) => resolvesTo(
                item.source,
                node.document.file.path,
                sourcePath,
            ),
        );

        const hasMatchingExport = (node.document.exports ?? []).some(
            (item) => item.source && resolvesTo(
                item.source,
                node.document.file.path,
                sourcePath,
            ),
        );

        if (!hasMatchingImport && !hasMatchingExport) {
            continue;
        }

        let ast: t.File;

        try {
            ast = sourceForRecast(node.document.content);
        } catch {
            return failure(
                `Unable to parse dependent file: ${node.document.file.path}`,
            );
        }

        for (const statement of ast.program.body) {
            const moduleSource =
                t.isImportDeclaration(statement) ||
                    t.isExportAllDeclaration(statement) ||
                    t.isExportNamedDeclaration(statement)
                    ? statement.source
                    : null;

            if (
                moduleSource &&
                resolvesTo(
                    moduleSource.value,
                    node.document.file.path,
                    sourcePath,
                )
            ) {
                moduleSource.value = importSpecifier(
                    node.document.file.path,
                    destinationPath,
                );
            }
        }

        edits.push({
            path: node.document.file.path,
            original: node.document.content,
            updated: print(ast).code,
        });
    }

    edits.push(
        {
            path: destinationPath,
            original: "",
            updated: movedContent,
            create: true,
        },
        {
            path: sourcePath,
            original: resolved.node.document.content,
            updated: "",
            delete: true,
        },
    );

    return {
        success: true,
        edits,
        diagnostics: [],
    };
}

function sourceForRecast(source: string): t.File {
    return parse(source, {
        parser: {
            parse(code: string) {
                return parseBabelAst(code);
            },
        },
    }) as unknown as t.File;
}

function isProjectDirectory(root: string, directory: string): boolean {
    if (path.isAbsolute(directory)) {
        return false;
    }

    const relative = path.relative(
        root,
        path.resolve(root, directory),
    );

    return relative !== ".." &&
        !relative.startsWith(`..${path.sep}`) &&
        !path.isAbsolute(relative);
}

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

    if (resolved.node.entities.length !== 1) {
        return failure(
            "Mongoose model deletion requires a file with exactly one entity.",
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
