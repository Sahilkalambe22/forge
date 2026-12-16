// path: packages\plugins\mern\src\editor\renameMongooseModel.ts


import * as t from "@babel/types";

import type { RenameOperation } from "../../../../core/src/operations/index.js";
import type { EntityExecutionContext } from "../../../../core/src/editor/context.js";
import type { EditResult } from "../../../../core/src/editor/types.js";

import {
    parseBabelAst,
    traverse,
    generateCode,
} from "../../../../core/src/parser/ast/index.js";

import { renameSymbolRepository } from "../../../../core/src/refactor/index.js";

import type { MongooseModelEntity } from "../entities/model.js";

function failure(diagnostic: string): EditResult {
    return {
        success: false,
        edits: [],
        diagnostics: [diagnostic],
    };
}

function isModelCall(callee: t.CallExpression["callee"]): boolean {
    if (t.isIdentifier(callee)) {
        return callee.name === "model";
    }

    return (
        t.isMemberExpression(callee) &&
        t.isIdentifier(callee.object, { name: "mongoose" }) &&
        t.isIdentifier(callee.property, { name: "model" })
    );
}

export function renameMongooseModel(
    context: EntityExecutionContext,
    operation: RenameOperation,
): EditResult {
    if (context.entity.type !== "model") {
        return failure("Entity is not a Mongoose model.");
    }

    const entity = context.entity as MongooseModelEntity;
    const oldName = entity.name;
    const newName = operation.data.newName;

    if (!/^[A-Z][A-Za-z0-9]*$/.test(newName)) {
        return failure(`Model name must be PascalCase: ${newName}`);
    }

    if (newName === oldName) {
        return failure("Model already has this name.");
    }

    const duplicate = context.intelligence.entities
        .findByName(newName)
        .some(item => item.type === "model" && item.id !== entity.id);

    if (duplicate) {
        return failure(`Mongoose model already exists: ${newName}`);
    }

    let edits: EditResult["edits"];

    try {
        edits = renameSymbolRepository(
            operation,
            context.intelligence,
        );
    } catch (error) {
        return failure(
            error instanceof Error
                ? error.message
                : "Unable to rename Mongoose model symbol.",
        );
    }

    const declarationEdit = edits.find(
        edit => edit.path === context.node.document.file.path,
    );

    if (!declarationEdit) {
        return failure("Unable to locate Mongoose model declaration file.");
    }

    let ast: t.File;

    try {
        ast = parseBabelAst(declarationEdit.updated);
    } catch {
        return failure("Unable to parse Mongoose model source.");
    }

    const matches: Array<{
        call: import("@babel/traverse").NodePath<t.CallExpression>;
        argument: t.StringLiteral;
    }> = [];

    traverse(ast, {
        CallExpression(callPath) {
            if (!isModelCall(callPath.node.callee)) {
                return;
            }

            const argument = callPath.node.arguments[0];

            if (
                t.isStringLiteral(argument) &&
                argument.value === oldName
            ) {
                matches.push({
                    call: callPath,
                    argument,
                });
            }
        },
    });

    if (matches.length !== 1) {
        return failure(
            `Expected one Mongoose model registration for "${oldName}", found ${matches.length}.`,
        );
    }

    const match = matches[0];

    if (!match) {
        return failure("Unable to locate Mongoose model registration.");
    }

    match.argument.value = newName;

    const schemaArgument = match.call.node.arguments[1];

    if (
        t.isIdentifier(schemaArgument) &&
        schemaArgument.name === `${oldName}Schema`
    ) {
        const binding = match.call.scope.getBinding(schemaArgument.name);

        if (
            !binding ||
            !t.isVariableDeclarator(binding.path.node)
        ) {
            return failure(
                `Unable to resolve schema variable: ${schemaArgument.name}`,
            );
        }

        const newSchemaName = `${newName}Schema`;

        if (binding.scope.bindings[newSchemaName]) {
            return failure(
                `Schema variable already exists: ${newSchemaName}`,
            );
        }

        binding.scope.rename(schemaArgument.name, newSchemaName);
    }

    declarationEdit.updated = generateCode(
        ast,
        declarationEdit.updated,
    );

    return {
        success: true,
        edits,
        diagnostics: [],
    };
}
