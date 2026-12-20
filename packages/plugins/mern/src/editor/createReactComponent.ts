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
        props?: string;
        values?: string;
    };
}

export function createReactComponentOperation(
    name: string,
    directory = "src/components",
    parent?: string,
    props?: string,
    values?: string,
): CreateReactComponentOperation {
    return {
        kind: "create",
        data: {
            type: "react-component",
            name,
            directory,
            parent,
            props,
            values,
        },
    };
}

export const createReactComponentExecutor: ExecutorExtension = {
    supports(
        _context,
        operation: Operation,
    ): boolean {
        return isCreateReactComponentOperation(operation);
    },

    execute(context, operation): EditResult {
        if (!isCreateReactComponentOperation(operation)) {
            return failure("Unsupported MERN create operation.");
        }

        const {
            directory,
            name,
            parent,
            props,
            values,
        } = operation.data;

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

        const componentProps = parseComponentProps(props);

        if (typeof componentProps === "string") {
            return failure(componentProps);
        }

        if (!parent && values !== undefined) {
            return failure("Component prop values require a parent component.");
        }

        const propValues = parseComponentPropValues(
            values,
            componentProps,
        );

        if (typeof propValues === "string") {
            return failure(propValues);
        }

        if (parent && componentProps.some(
            (prop) => !prop.optional && !propValues.has(prop.name),
        )) {
            return failure(
                "Cannot render a component with required props without values.",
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
            updated: componentSource(name, componentProps),
            create: true,
        }];

        if (parent) {
            const parentEdit = renderInParent(
                context,
                parent,
                name,
                filePath,
                propValues,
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
    props: readonly ComponentProp[],
): string {
    if (props.length > 0) {
        return [
            `export interface ${name}Props {`,
            ...props.map(
                (prop) => `    ${prop.name}${prop.optional ? "?" : ""}: ${prop.type};`,
            ),
            "}",
            "",
            `export default function ${name}({`,
            ...props.map((prop) => `    ${prop.name},`),
            `}: ${name}Props) {`,
            `    return <div>${name}</div>;`,
            "}",
            "",
        ].join("\n");
    }

    return [
        `export default function ${name}() {`,
        `    return <div>${name}</div>;`,
        "}",
        "",
    ].join("\n");
}

interface ComponentProp {
    name: string;
    optional: boolean;
    type: "string" | "number" | "boolean";
}

type ComponentPropValue = string | number | boolean;

function parseComponentProps(
    source: string | undefined,
): readonly ComponentProp[] | string {
    if (source === undefined) {
        return [];
    }

    const declarations = source.split(",").map((value) => value.trim());

    if (declarations.some((value) => !value)) {
        return "Component props must be comma-separated declarations.";
    }

    const names = new Set<string>();
    const props: ComponentProp[] = [];

    for (const declaration of declarations) {
        // shortcut: supports simple primitive props; upgrade to a TypeScript type parser when object or union props are needed.
        const match = declaration.match(
            /^([A-Za-z_$][A-Za-z0-9_$]*)(\?)?:\s*(string|number|boolean)$/,
        );

        if (!match) {
            return `Invalid component prop: ${declaration}`;
        }

        if (names.has(match[1])) {
            return `Duplicate component prop: ${match[1]}`;
        }

        names.add(match[1]);
        props.push({
            name: match[1],
            optional: match[2] === "?",
            type: match[3] as ComponentProp["type"],
        });
    }

    return props;
}

function parseComponentPropValues(
    source: string | undefined,
    props: readonly ComponentProp[],
): ReadonlyMap<string, ComponentPropValue> | string {
    if (source === undefined) {
        return new Map();
    }

    const propTypes = new Map(
        props.map((prop) => [prop.name, prop.type]),
    );
    const values = new Map<string, ComponentPropValue>();
    const declarations = source.split(",").map((value) => value.trim());

    if (declarations.some((value) => !value)) {
        return "Component prop values must be comma-separated declarations.";
    }

    for (const declaration of declarations) {
        const match = declaration.match(
            /^([A-Za-z_$][A-Za-z0-9_$]*):\s*("[^"]*"|'[^']*'|-?\d+(?:\.\d+)?|true|false)$/,
        );

        if (!match) {
            return `Invalid component prop value: ${declaration}`;
        }

        const type = propTypes.get(match[1]);

        if (!type) {
            return `Unknown component prop value: ${match[1]}`;
        }

        if (values.has(match[1])) {
            return `Duplicate component prop value: ${match[1]}`;
        }

        const value = parsePropValue(match[2]);

        if (typeof value !== type) {
            return `Component prop value type does not match ${match[1]}: expected ${type}`;
        }

        values.set(match[1], value);
    }

    return values;
}

function parsePropValue(
    source: string,
): ComponentPropValue {
    if (source === "true" || source === "false") {
        return source === "true";
    }

    if (/^-?\d+(?:\.\d+)?$/.test(source)) {
        return Number(source);
    }

    return source.slice(1, -1);
}

function renderInParent(
    context: Parameters<ExecutorExtension["execute"]>[0],
    parentName: string,
    componentName: string,
    componentPath: string,
    propValues: ReadonlyMap<string, ComponentPropValue>,
): EditResult["edits"][number] | string {
    const parents = context.intelligence.entities
        .findByType("component")
        .filter((component) => component.name === parentName);

    if (parents.length === 0) {
        return `Unable to find parent component: ${parentName}`;
    }

    if (parents.length > 1) {
        return `Parent component is ambiguous: ${parentName}`;
    }

    const [parent] = parents;

    const parentNode = context.intelligence.findFile(parent.file);

    if (!parentNode) {
        return `Unable to read parent component: ${parentName}`;
    }

    const source = parentNode.document.content;
    const ast = parse(source, {
        parser: { parse: parseBabelAst },
    }) as unknown as t.File;

    if (hasProgramBinding(ast.program, componentName)) {
        return `Parent already declares a binding named ${componentName}.`;
    }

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
    appendJsxChild(
        returned,
        t.jsxElement(
            t.jsxOpeningElement(
                t.jsxIdentifier(componentName),
                [...propValues].map(([name, value]) =>
                    t.jsxAttribute(
                        t.jsxIdentifier(name),
                        typeof value === "string"
                            ? t.stringLiteral(value)
                            : t.jsxExpressionContainer(
                                typeof value === "number"
                                    ? t.numericLiteral(value)
                                    : t.booleanLiteral(value),
                            ),
                    ),
                ),
                true,
            ),
            null,
            [],
        ),
    );

    ast.program.body.unshift(
        t.importDeclaration(
            [t.importDefaultSpecifier(t.identifier(componentName))],
            t.stringLiteral(importSpecifier(parent.file, componentPath)),
        ),
    );

    return {
        path: parent.file,
        original: source,
        updated: print(ast).code,
    };
}

function hasProgramBinding(
    program: t.Program,
    name: string,
): boolean {
    return program.body.some((statement) => {
        if (t.isImportDeclaration(statement)) {
            return statement.specifiers.some(
                (specifier) => specifier.local.name === name,
            );
        }

        if (t.isExportNamedDeclaration(statement) && statement.declaration) {
            return declarationBinds(statement.declaration, name);
        }

        if (t.isExportDefaultDeclaration(statement)) {
            const declaration = statement.declaration;

            return (t.isFunctionDeclaration(declaration) ||
                t.isClassDeclaration(declaration)) &&
                declaration.id?.name === name;
        }

        return declarationBinds(statement, name);
    });
}

function declarationBinds(
    declaration: t.Statement | t.Declaration,
    name: string,
): boolean {
    if (t.isFunctionDeclaration(declaration) ||
        t.isClassDeclaration(declaration)) {
        return declaration.id?.name === name;
    }

    return t.isVariableDeclaration(declaration) &&
        declaration.declarations.some(
            (candidate) =>
                t.isIdentifier(candidate.id, { name }),
        );
}

function appendJsxChild(
    parent: t.JSXElement | t.JSXFragment,
    child: t.JSXElement,
): void {
    if (t.isJSXElement(parent) && parent.openingElement.selfClosing) {
        parent.openingElement.selfClosing = false;
        parent.closingElement = t.jsxClosingElement(
            t.cloneNode(parent.openingElement.name),
        );
    }

    parent.children.push(child);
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

    const functionDeclaration = program.body.find(
        (statement): statement is t.FunctionDeclaration =>
            t.isFunctionDeclaration(statement) &&
            statement.id?.name === parentName,
    );

    if (functionDeclaration) {
        return functionDeclaration.body;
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
