import path from "node:path";
import { parse, print } from "recast";
import * as t from "@babel/types";

import { parseBabelAst } from "../../../../core/src/parser/ast/index.js";
import type { EditResult } from "../../../../core/src/editor/types.js";
import type { ExecutorExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type { CreateOperation, Operation } from "../../../../core/src/operations/index.js";

export interface CreateReactComponentOperation extends CreateOperation {
    data: {
        type: "react-component";
        name: string;
        directory: string;
        parent?: string;
    };
}

export function createReactComponentOperation(
    name: string,
    directory = "src/components",
    parent?: string,
): CreateReactComponentOperation {
    return {
        kind: "create",
        data: {
            type: "react-component",
            name,
            directory,
            parent,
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

        const { directory, name, parent } = operation.data;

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

        const edits: EditResult["edits"] = [{
            path: filePath,
            original: "",
            updated: componentSource(name),
            create: true,
        }];

        if (parent) {
            const parentEdit = renderInParent(
                context,
                parent,
                name,
                filePath,
            );

            if (typeof parentEdit === "string") {
                return failure(parentEdit);
            }

            edits.push(parentEdit);
        }

        return {
            success: true,
            edits,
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

function renderInParent(
    context: Parameters<ExecutorExtension["execute"]>[0],
    parentName: string,
    componentName: string,
    componentPath: string,
): EditResult["edits"][number] | string {
    const parent = context.intelligence
        .getComponents()
        .find((component) => component.name === parentName);

    if (!parent) {
        return `Unable to find parent component: ${parentName}`;
    }

    const parentNode = context.intelligence.findFile(parent.path);

    if (!parentNode) {
        return `Unable to read parent component: ${parentName}`;
    }

    const source = parentNode.document.content;
    const ast = parse(source, {
        parser: { parse: parseBabelAst },
    }) as unknown as t.File;

    const parentBody = findParentBody(ast.program, parentName);
    const parentExpression = findParentExpression(ast.program, parentName);

    if (!parentBody && !parentExpression) {
        return `Parent component must be a default-exported function, arrow function, or class: ${parentName}`;
    }

    const returnStatement = parentBody?.body.find(
        (statement): statement is t.ReturnStatement =>
            t.isReturnStatement(statement) &&
            (t.isJSXElement(statement.argument) ||
                t.isJSXFragment(statement.argument)),
    );

    const returned = parentExpression ?? returnStatement?.argument;

    if (!returned ||
        (!t.isJSXElement(returned) && !t.isJSXFragment(returned))) {
        return `Parent component must return JSX: ${parentName}`;
    }

    // shortcut: supports direct JSX expression bodies; upgrade when conditional arrow bodies need insertion strategies.
    const children = returned.children;
    children.push(
        t.jsxElement(
            t.jsxOpeningElement(
                t.jsxIdentifier(componentName),
                [],
                true,
            ),
            null,
            [],
        ),
    );

    ast.program.body.unshift(
        t.importDeclaration(
            [t.importDefaultSpecifier(t.identifier(componentName))],
            t.stringLiteral(importSpecifier(parent.path, componentPath)),
        ),
    );

    return {
        path: parent.path,
        original: source,
        updated: print(ast).code,
    };
}

function findParentBody(
    program: t.Program,
    parentName: string,
): t.BlockStatement | undefined {
    const defaultFunction = program.body.find(
        (statement): statement is t.ExportDefaultDeclaration =>
            t.isExportDefaultDeclaration(statement) &&
            t.isFunctionDeclaration(statement.declaration) &&
            statement.declaration.id?.name === parentName,
    );

    if (defaultFunction && t.isFunctionDeclaration(defaultFunction.declaration)) {
        return defaultFunction.declaration.body;
    }

    const defaultClass = program.body.find(
        (statement): statement is t.ExportDefaultDeclaration =>
            t.isExportDefaultDeclaration(statement) &&
            t.isClassDeclaration(statement.declaration) &&
            statement.declaration.id?.name === parentName,
    );

    if (defaultClass && t.isClassDeclaration(defaultClass.declaration)) {
        return findRenderBody(defaultClass.declaration);
    }

    const isDefaultExported = hasDefaultExport(program, parentName);

    if (!isDefaultExported) {
        return undefined;
    }

    const classDeclaration = program.body.find(
        (statement): statement is t.ClassDeclaration =>
            t.isClassDeclaration(statement) &&
            statement.id?.name === parentName,
    );

    if (classDeclaration) {
        return findRenderBody(classDeclaration);
    }

    const variable = program.body.find(
        (statement): statement is t.VariableDeclaration =>
            t.isVariableDeclaration(statement) &&
            statement.declarations.some(
                (declaration) =>
                    t.isIdentifier(declaration.id, { name: parentName }) &&
                    t.isArrowFunctionExpression(declaration.init) &&
                    t.isBlockStatement(declaration.init.body),
            ),
    );
    const declaration = variable?.declarations.find(
        (candidate) =>
            t.isIdentifier(candidate.id, { name: parentName }) &&
            t.isArrowFunctionExpression(candidate.init) &&
            t.isBlockStatement(candidate.init.body),
    );

    return declaration && t.isArrowFunctionExpression(declaration.init) &&
        t.isBlockStatement(declaration.init.body)
        ? declaration.init.body
        : undefined;
}

function findParentExpression(
    program: t.Program,
    parentName: string,
): t.JSXElement | t.JSXFragment | undefined {
    if (!hasDefaultExport(program, parentName)) {
        return undefined;
    }

    const declaration = program.body.find(
        (statement): statement is t.VariableDeclaration =>
            t.isVariableDeclaration(statement) &&
            statement.declarations.some(
                (candidate) =>
                    t.isIdentifier(candidate.id, { name: parentName }) &&
                    t.isArrowFunctionExpression(candidate.init) &&
                    (t.isJSXElement(candidate.init.body) ||
                        t.isJSXFragment(candidate.init.body)),
            ),
    )?.declarations.find(
        (candidate) =>
            t.isIdentifier(candidate.id, { name: parentName }) &&
            t.isArrowFunctionExpression(candidate.init) &&
            (t.isJSXElement(candidate.init.body) ||
                t.isJSXFragment(candidate.init.body)),
    );

    if (!declaration || !t.isArrowFunctionExpression(declaration.init)) {
        return undefined;
    }

    return t.isJSXElement(declaration.init.body) ||
        t.isJSXFragment(declaration.init.body)
        ? declaration.init.body
        : undefined;
}

function hasDefaultExport(
    program: t.Program,
    parentName: string,
): boolean {
    return program.body.some(
        (statement) =>
            t.isExportDefaultDeclaration(statement) &&
            t.isIdentifier(statement.declaration, { name: parentName }),
    );
}

function findRenderBody(
    classDeclaration: t.ClassDeclaration,
): t.BlockStatement | undefined {
    const renderMethod = classDeclaration.body.body.find(
        (member): member is t.ClassMethod =>
            t.isClassMethod(member) &&
            !member.static &&
            t.isIdentifier(member.key, { name: "render" }),
    );

    return renderMethod?.body;
}

function importSpecifier(
    parentPath: string,
    componentPath: string,
): string {
    const relative = path.relative(
        path.dirname(parentPath),
        componentPath,
    );
    const extension = path.extname(relative);
    const withoutExtension = relative.slice(0, -extension.length)
        .replaceAll(path.sep, "/");

    return withoutExtension.startsWith(".")
        ? withoutExtension
        : `./${withoutExtension}`;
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
