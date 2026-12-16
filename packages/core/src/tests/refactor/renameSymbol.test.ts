// path: packages\core\src\tests\renameSymbol.test.ts


import { describe, expect, it } from "vitest";

import { parseDocument } from "../../parser/parser.js";
import { traverse } from "../../parser/ast/index.js";
import { renameSymbol } from "../../refactor/rename/renameSymbol.js";
import type { CodeSymbol } from "../../symbols/index.js";
import type { Document } from "../../parser/types.js";
import { ResolvedReference } from "../../resolver/index.js";

describe("renameSymbol", () => {
    it("preserves unrelated formatting and comments", () => {
        const source = [
            'import React from "react";',
            "",
            "// Keep this comment and spacing.",
            "const App = () => {",
            "  return (",
            "    <div>",
            "      <span>Unrelated content</span>",
            "    </div>",
            "  );",
            "};",
            "",
            "export default App;",
            "",
        ].join("\n");

        const document: Document = {
            file: {
                path: "/project/App.tsx",
                relativePath: "App.tsx",
                extension: ".tsx",
                size: source.length,
            },
            content: source,
            language: "tsx",
        };

        const parsed = parseDocument(document);

        if (!parsed) {
            throw new Error("Failed to parse test document.");
        }

        let location: CodeSymbol["location"] | undefined;

        traverse(parsed.ast, {
            VariableDeclarator(path) {
                if (
                    path.node.id.type === "Identifier" &&
                    path.node.id.name === "App"
                ) {
                    location = path.node.id.loc ?? undefined;
                }
            },
        });

        if (!location) {
            throw new Error("Could not find App declaration.");
        }

        const symbol: CodeSymbol = {
            id: "App",
            name: "App",
            kind: "variable",
            exported: true,
            defaultExport: true,
            location,
        };

        const result = renameSymbol(
            parsed,
            symbol,
            [],
            "AppTest",
        );

        const expected = source
            .replace("const App =", "const AppTest =")
            .replace("export default App;", "export default AppTest;");

        expect(result.updated).toBe(expected);
    });

    it("preserves CRLF line endings", () => {
        const source = [
            "const App = () => {",
            "    return <div />;",
            "};",
        ].join("\r\n");

        const document: Document = {
            file: {
                path: "/project/App.tsx",
                relativePath: "App.tsx",
                extension: ".tsx",
                size: source.length,
            },
            content: source,
            language: "tsx",
        };

        const parsed = parseDocument(document);

        if (!parsed) {
            throw new Error("Failed to parse test document.");
        }

        let location: CodeSymbol["location"] | undefined;

        traverse(parsed.ast, {
            VariableDeclarator(path) {
                if (
                    path.node.id.type === "Identifier" &&
                    path.node.id.name === "App"
                ) {
                    location = path.node.id.loc ?? undefined;
                }
            },
        });

        if (!location) {
            throw new Error("Could not find App declaration.");
        }

        const symbol: CodeSymbol = {
            id: "App",
            name: "App",
            kind: "variable",
            exported: false,
            defaultExport: false,
            location,
        };

        const result = renameSymbol(parsed, symbol, [], "AppTest");

        expect(result.updated).toBe(
            source.replace("const App =", "const AppTest ="),
        );
    });
    it("renames named imports without changing local aliases", () => {
        const source = [
            'import { App as LocalApp } from "./App";',
            "",
            "const View = () => <LocalApp />;",
            "",
        ].join("\n");

        const document: Document = {
            file: {
                path: "/project/View.tsx",
                relativePath: "View.tsx",
                extension: ".tsx",
                size: source.length,
            },
            content: source,
            language: "tsx",
        };

        const parsed = parseDocument(document);

        if (!parsed) {
            throw new Error("Failed to parse test document.");
        }

        let referenceLocation: NonNullable<
            import("@babel/types").Node["loc"]
        > | undefined;

        traverse(parsed.ast, {
            JSXIdentifier(path) {
                if (
                    path.node.name === "LocalApp" &&
                    path.isReferencedIdentifier()
                ) {
                    referenceLocation = path.node.loc ?? undefined;
                }
            },
        });

        if (!referenceLocation) {
            throw new Error("Could not find LocalApp reference.");
        }

        const referenceName = "LocalApp";

        const reference = {
            id: `View.tsx::${referenceName}@${referenceLocation.start.line}:${referenceLocation.start.column}`,
            name: referenceName,
            kind: "identifier" as const,
            location: referenceLocation,
        };

        const resolvedReference: ResolvedReference = {
            node: {} as never,
            reference,
            symbol: {
                id: "App",
                name: "App",
                kind: "function" as const,
                exported: true,
                defaultExport: false,
                location: referenceLocation,
            },
            symbolOwner: null,
            entity: null,
            resolutionStatus: "resolved",
        };

        const symbol: CodeSymbol = {
            id: "App",
            name: "App",
            kind: "function",
            exported: true,
            defaultExport: true,
            location: referenceLocation,
        };

        const result = renameSymbol(
            parsed,
            symbol,
            [resolvedReference],
            "AppTest",
        );

        const expected = [
            'import { AppTest as LocalApp } from "./App";',
            "",
            "const View = () => <LocalApp />;",
            "",
        ].join("\n");

        expect(result.updated).toBe(expected);
    });
    it("renames unaliased named imports and their references", () => {
        const source = [
            'import { App } from "./App";',
            "",
            "const View = () => <App />;",
            "",
        ].join("\n");

        const document: Document = {
            file: {
                path: "/project/View.tsx",
                relativePath: "View.tsx",
                extension: ".tsx",
                size: source.length,
            },
            content: source,
            language: "tsx",
        };

        const parsed = parseDocument(document);

        if (!parsed) {
            throw new Error("Failed to parse test document.");
        }

        let referenceLocation: CodeSymbol["location"] | undefined;

        traverse(parsed.ast, {
            JSXIdentifier(path) {
                if (
                    path.node.name === "App" &&
                    path.isReferencedIdentifier()
                ) {
                    referenceLocation = path.node.loc ?? undefined;
                }
            },
        });

        if (!referenceLocation) {
            throw new Error("Could not find App reference.");
        }

        const reference = {
            id: `View.tsx::App@${referenceLocation.start.line}:${referenceLocation.start.column}`,
            name: "App",
            kind: "identifier" as const,
            location: referenceLocation,
        };

        const resolvedReference: ResolvedReference = {
            node: {} as never,
            reference,
            symbol: null,
            symbolOwner: null,
            entity: null,
            resolutionStatus: "unresolved",
        };

        const symbol: CodeSymbol = {
            id: "App",
            name: "App",
            kind: "function",
            exported: true,
            defaultExport: false,
            location: referenceLocation,
        };

        const result = renameSymbol(
            parsed,
            symbol,
            [resolvedReference],
            "AppTest",
        );

        expect(result.updated).toBe([
            'import { AppTest } from "./App";',
            "",
            "const View = () => <AppTest />;",
            "",
        ].join("\n"));
    });
    it("renames an exported function declaration", () => {
        const source = [
            "export function App() {",
            "    return null;",
            "}",
            "",
        ].join("\n");

        const document: Document = {
            file: {
                path: "/project/App.tsx",
                relativePath: "App.tsx",
                extension: ".tsx",
                size: source.length,
            },
            content: source,
            language: "tsx",
        };

        const parsed = parseDocument(document);

        if (!parsed) {
            throw new Error("Failed to parse test document.");
        }

        let location: CodeSymbol["location"] | undefined;

        traverse(parsed.ast, {
            FunctionDeclaration(path) {
                if (path.node.id?.name === "App") {
                    location = path.node.id.loc ?? undefined;
                }
            },
        });

        if (!location) {
            throw new Error("Could not find App declaration.");
        }

        const symbol: CodeSymbol = {
            id: "App",
            name: "App",
            kind: "function",
            exported: true,
            defaultExport: false,
            location,
        };

        const result = renameSymbol(parsed, symbol, [], "AppTest");

        expect(result.updated).toBe(
            source.replace("function App()", "function AppTest()"),
        );
    });
});
