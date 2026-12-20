// path: packages\plugins\mern\src\parser\react\analyzer.test.ts

import { describe, expect, it } from "vitest";

import { parseBabelAst } from "../../../../../core/src/parser/ast/index.js";
import { analyzeReact } from "./analyzer.js";

describe("analyzeReact lazy imports", () => {
    it("detects dynamic imports passed to React.lazy", () => {
        const ast = parseBabelAst(`
            import { lazy } from "react";

            const Home = lazy(() => import("./pages/Home"));
            const About = lazy(() => import("./pages/About"));
        `);

        expect(analyzeReact(ast).lazyImports).toEqual([
            "./pages/Home",
            "./pages/About",
        ]);
    });

    it("ignores dynamic imports outside React.lazy", () => {
        const ast = parseBabelAst(`
            import { lazy } from "react";

            const module = import("./pages/Home");
        `);

        expect(analyzeReact(ast).lazyImports).toEqual([]);
    });

    it("ignores functions named lazy that are not imported from React", () => {
        const ast = parseBabelAst(`
            function lazy(callback) {
                return callback();
            }

            const Home = lazy(() => import("./pages/Home"));
        `);

        expect(analyzeReact(ast).lazyImports).toEqual([]);
    });

    it("ignores React.lazy calls without a literal module path", () => {
        const ast = parseBabelAst(`
            import { lazy } from "react";

            const path = "./pages/Home";
            const Home = lazy(() => import(path));
        `);

        expect(analyzeReact(ast).lazyImports).toEqual([]);
    });
});
