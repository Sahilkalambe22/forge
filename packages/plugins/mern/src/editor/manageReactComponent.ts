// path: packages\plugins\mern\src\editor\manageReactComponent.ts

import path from "node:path";
import { parse, print } from "recast";
import * as t from "@babel/types";

import { parseBabelAst } from "../../../../core/src/parser/ast/index.js";
import type { EditResult } from "../../../../core/src/editor/types.js";
import type { ExecutorExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type { DeleteOperation, MoveOperation, Operation, UpdateOperation } from "../../../../core/src/operations/index.js";
import type { ExecutionContext } from "../../../../core/src/editor/index.js";


function parseComponentAst(source: string): t.File {
    return parse(source, {
        parser: {
            parse(code: string) {
                return parseBabelAst(code);
            },
        },
    }) as unknown as t.File;
}

export const manageReactComponentExecutor: ExecutorExtension = {
    supports(
        context: ExecutionContext,
        operation: Operation,
    ): boolean {
        if (
            operation.kind !== "update" &&
            operation.kind !== "move" &&
            operation.kind !== "delete"
        ) {
            return false;
        }

        if (
            operation.kind === "update" &&
            operation.data.type !== "react-component-prop"
        ) {
            return false;
        }

        const resolved = context.resolver.resolveEntity(
            operation.entityId,
        );

        return resolved?.entity.type === "component";
    },

    execute(context, operation): EditResult {
        if (operation.kind === "update") {
            return addComponentProp(context, operation);
        }

        if (operation.kind === "move") {
            return moveComponent(context, operation);
        }

        if (operation.kind === "delete") {
            return deleteComponent(context, operation);
        }

        return failure("Unsupported MERN component operation.");
    },
};

function addComponentProp(
    context: Parameters<ExecutorExtension["execute"]>[0],
    operation: UpdateOperation,
): EditResult {
    if (operation.data.type !== "react-component-prop" ||
        typeof operation.data.prop !== "string") {
        return failure("Unsupported React component update.");
    }

    const resolved = context.resolver.resolveEntity(operation.entityId);

    if (!resolved || resolved.entity.type !== "component") {
        return failure("Unable to resolve React component for update.");
    }

    const prop = parseProp(operation.data.prop);

    if (typeof prop === "string") {
        return failure(prop);
    }

    const source = resolved.node.document.content;
    const ast = parseComponentAst(source);
    const component = findComponentFunction(
        ast.program,
        resolved.entity.name,
    );

    if (!component) {
        return failure(`Component must be a named function: ${resolved.entity.name}`);
    }

    const interfaceName = `${resolved.entity.name}Props`;
    const propsInterface = ast.program.body.find(
        (statement): statement is t.TSInterfaceDeclaration =>
            t.isTSInterfaceDeclaration(statement) &&
            statement.id.name === interfaceName,
    );

    if (propsInterface?.body.body.some(
        (member) => t.isTSPropertySignature(member) &&
            t.isIdentifier(member.key, { name: prop.name }),
    )) {
        return failure(`Component prop already exists: ${prop.name}`);
    }

    const signature = t.tsPropertySignature(
        t.identifier(prop.name),
        t.tsTypeAnnotation(typeNode(prop.type)),
    );
    signature.optional = prop.optional;

    if (propsInterface) {
        propsInterface.body.body.push(signature);
    } else {
        if (component.params.length > 0) {
            return failure("Component props must use a generated Props interface.");
        }

        ast.program.body.unshift(
            t.exportNamedDeclaration(
                t.tsInterfaceDeclaration(
                    t.identifier(interfaceName),
                    null,
                    [],
                    t.tsInterfaceBody([signature]),
                ),
                [],
            ),
        );
        component.params.push(propsPattern(prop, interfaceName));
    }

    if (propsInterface) {
        const parameter = component.params[0];

        if (!parameter || !t.isObjectPattern(parameter)) {
            return failure("Component props must use a generated Props interface.");
        }

        parameter.properties.push(
            propBinding(prop.name),
        );
    }

    return success([{
        path: resolved.node.document.file.path,
        original: source,
        updated: print(ast).code,
    }]);
}

function deleteComponent(
    context: Parameters<ExecutorExtension["execute"]>[0],
    operation: DeleteOperation,
): EditResult {
    const resolved = context.resolver.resolveEntity(operation.entityId);

    if (!resolved || resolved.entity.type !== "component") {
        return failure("Unable to resolve React component for deletion.");
    }

    if (!context.intelligence.entities.isUnused(resolved.entity.id) ||
        !context.intelligence.files.isUnused(resolved.node.document.file.path)) {
        return failure(`Component is still in use: ${resolved.entity.name}`);
    }

    if (resolved.node.entities.filter((entity) => entity.type === "component").length !== 1) {
        return failure("Component deletion requires a file with exactly one component.");
    }

    return success([{
        path: resolved.node.document.file.path,
        original: resolved.node.document.content,
        updated: "",
        delete: true,
    }]);
}

function moveComponent(
    context: Parameters<ExecutorExtension["execute"]>[0],
    operation: MoveOperation,
): EditResult {
    const resolved = context.resolver.resolveEntity(operation.entityId);

    if (!resolved || resolved.entity.type !== "component") {
        return failure("Unable to resolve React component for move.");
    }

    if (!isProjectDirectory(context.projectRoot, operation.data.destination)) {
        return failure(`Component destination must stay inside the project: ${operation.data.destination}`);
    }

    if (resolved.node.entities.filter((entity) => entity.type === "component").length !== 1) {
        return failure("Component move requires a file with exactly one component.");
    }

    const sourcePath = resolved.node.document.file.path;
    const destinationPath = path.resolve(
        context.projectRoot,
        operation.data.destination,
        path.basename(sourcePath),
    );

    if (sourcePath === destinationPath) {
        return failure("Component is already in that destination.");
    }

    if (context.intelligence.findFile(destinationPath)) {
        return failure(`Component destination already exists: ${destinationPath}`);
    }

    // Resolve the component's existing relative imports before changing its location.
    const movedAst = parseComponentAst(resolved.node.document.content);
    const resolvedImports = context.resolver.resolveNode(resolved.node).imports;

    for (const statement of movedAst.program.body) {
        if (!t.isImportDeclaration(statement)) {
            continue;
        }

        const source = statement.source.value;
        if (!source.startsWith(".")) {
            continue;
        }

        const target = resolvedImports.find(
            (item) => item.source === source,
        )?.target;

        if (!target) {
            return failure(
                `Cannot move component because relative import cannot be resolved: ${source}`,
            );
        }

        statement.source.value = importSpecifier(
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

        const ast = parseComponentAst(node.document.content);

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

    return success(edits);
}

function parseProp(source: string): Prop | string {
    const match = source.match(/^([A-Za-z_$][A-Za-z0-9_$]*)(\?)?:\s*(string|number|boolean)$/);

    if (!match) {
        return `Invalid component prop: ${source}`;
    }

    return { name: match[1], optional: match[2] === "?", type: match[3] as Prop["type"] };
}

function findComponentFunction(
    program: t.Program,
    name: string,
): t.FunctionDeclaration | undefined {
    for (const statement of program.body) {
        if (
            t.isFunctionDeclaration(statement) &&
            statement.id?.name === name
        ) {
            return statement;
        }

        if (
            t.isExportNamedDeclaration(statement) &&
            t.isFunctionDeclaration(statement.declaration) &&
            statement.declaration.id?.name === name
        ) {
            return statement.declaration;
        }

        if (
            t.isExportDefaultDeclaration(statement) &&
            t.isFunctionDeclaration(statement.declaration) &&
            statement.declaration.id?.name === name
        ) {
            return statement.declaration;
        }
    }

    return undefined;
}

interface Prop { name: string; optional: boolean; type: "string" | "number" | "boolean"; }

function propsPattern(prop: Prop, interfaceName: string): t.ObjectPattern {
    const pattern = t.objectPattern([
        propBinding(prop.name),
    ]);
    pattern.typeAnnotation = t.tsTypeAnnotation(
        t.tsTypeReference(t.identifier(interfaceName)),
    );
    return pattern;
}

function propBinding(name: string): t.ObjectProperty {
    const property = t.objectProperty(
        t.identifier(name),
        t.identifier(name),
    );
    property.shorthand = true;
    return property;
}

function typeNode(type: Prop["type"]): t.TSType {
    return type === "string" ? t.tsStringKeyword() :
        type === "number" ? t.tsNumberKeyword() : t.tsBooleanKeyword();
}

function isProjectDirectory(root: string, directory: string): boolean {
    if (path.isAbsolute(directory)) {
        return false;
    }

    const relative = path.relative(
        root,
        path.resolve(root, directory),
    );

    return relative === "" ||
        (!relative.startsWith(`..${path.sep}`) &&
            relative !== ".." &&
            !path.isAbsolute(relative));
}

function resolvesTo(source: string, from: string, target: string): boolean {
    if (!source.startsWith(".")) return false;
    return normalPath(removeExtension(path.resolve(path.dirname(from), source))) ===
        normalPath(removeExtension(target));
}

function normalPath(filePath: string): string {
    return filePath.replaceAll("\\", "/");
}

function removeExtension(filePath: string): string {
    const extension = path.extname(filePath);
    return extension ? filePath.slice(0, -extension.length) : filePath;
}

function importSpecifier(from: string, to: string): string {
    const relative = removeExtension(path.relative(path.dirname(from), to)).replaceAll(path.sep, "/");
    return relative.startsWith(".") ? relative : `./${relative}`;
}

function success(edits: EditResult["edits"]): EditResult { return { success: true, edits, diagnostics: [] }; }
function failure(diagnostic: string): EditResult { return { success: false, edits: [], diagnostics: [diagnostic] }; }
