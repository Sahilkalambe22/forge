// path: packages\plugins\mern\src\parser\react\visitor.test.ts

import { describe, expect, it } from "vitest";

import { parseBabelAst } from "../../../../../core/src/parser/ast/index.js";
import { visitReactComponents } from "./visitor.js";

describe("visitReactComponents", () => {
    it("recognizes a component declared with a default export", () => {
        const ast = parseBabelAst(`
            export default function Home() {
                return <div />;
            }
        `);

        expect(visitReactComponents(ast)).toContainEqual({
            name: "Home",
            kind: "function",
            exported: true,
            defaultExport: true,
        });
    });

    it("recognizes a separately declared default-exported component", () => {
        const ast = parseBabelAst(`
            const Home = () => <div />;
            export default Home;
        `);

        expect(visitReactComponents(ast)).toContainEqual({
            name: "Home",
            kind: "arrow",
            exported: true,
            defaultExport: true,
        });
    });

    it("recognizes a separately declared named-exported component", () => {
        const ast = parseBabelAst(`
            const Home = () => <div />;
            export { Home };
        `);

        expect(visitReactComponents(ast)).toContainEqual({
            name: "Home",
            kind: "arrow",
            exported: true,
            defaultExport: false,
        });
    });

    it("does not mark an unexported component as exported", () => {
        const ast = parseBabelAst(`
            const Home = () => <div />;
        `);

        expect(visitReactComponents(ast)).toContainEqual({
            name: "Home",
            kind: "arrow",
            exported: false,
            defaultExport: false,
        });
    });
});
