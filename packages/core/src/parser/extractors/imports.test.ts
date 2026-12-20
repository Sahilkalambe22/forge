// path: packages\core\src\parser\extractors\imports.test.ts

import { describe, expect, it } from "vitest";

import { parseBabelAst } from "../ast/babel.js";
import { analyzeImports } from "./imports.js";

describe("Import extractor", () => {
    it("extracts static, dynamic and CommonJS imports", () => {
        const ast = parseBabelAst(`
            import App from "./App";
            import "./styles.css";

            const Home = import("./pages/Home");

            const routes = require("./routes");
        `);

        const imports = analyzeImports(ast);

        expect(
            imports.map(({ source, kind }) => ({
                source,
                kind,
            })),
        ).toEqual([
            { source: "./App", kind: "static" },
            { source: "./styles.css", kind: "static" },
            { source: "./pages/Home", kind: "dynamic" },
            { source: "./routes", kind: "commonjs" },
        ]);
    });

    it("preserves static import specifiers", () => {
        const ast = parseBabelAst(`
            import App, { useState } from "./App";
        `);

        const imports = analyzeImports(ast);

        expect(imports[0]).toMatchObject({
            source: "./App",
            kind: "static",
            isSideEffectOnly: false,
            specifiers: [
                {
                    type: "default",
                    imported: "default",
                    local: "App",
                },
                {
                    type: "named",
                    imported: "useState",
                    local: "useState",
                },
            ],
        });
    });

    it("ignores non-literal require calls", () => {
        const ast = parseBabelAst(`
            const moduleName = "./routes";
            const routes = require(moduleName);
        `);

        expect(analyzeImports(ast)).toEqual([]);
    });

    it("ignores shadowed require calls", () => {
        const ast = parseBabelAst(`
            function load(require) {
                return require("./custom");
            }
        `);

        expect(analyzeImports(ast)).toEqual([]);
    });
});
