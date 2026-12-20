import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import type { ExecutionContext } from "../../../../core/src/editor/context.js";
import { createForgeEngine } from "../../../../core/src/engine/index.js";
import type { GraphNode } from "../../../../core/src/graph/index.js";
import { mernPlugin } from "../plugin.js";
import {
    createReactComponentExecutor,
    createReactComponentOperation,
} from "./createReactComponent.js";

function createContext(
    existingFile?: GraphNode,
    components: Array<{ name: string; file: string }> = [],
    parentNode?: GraphNode,
): ExecutionContext {
    return {
        projectRoot: "repo",
        resolver: {} as ExecutionContext["resolver"],
        intelligence: {
            findFile: (filePath: string) =>
                filePath === parentNode?.document.file.path
                    ? parentNode
                    : existingFile,
            entities: {
                findByType: () => components,
            },
        } as unknown as ExecutionContext["intelligence"],
        renameHandlers: {} as ExecutionContext["renameHandlers"],
    };
}

describe("createReactComponentExecutor", () => {
    it("creates an exclusive component file edit", () => {
        const result = createReactComponentExecutor.execute(
            createContext(),
            createReactComponentOperation("ProfileCard"),
        );

        expect(result).toEqual({
            success: true,
            edits: [{
                path: path.resolve(
                    "repo",
                    "src",
                    "components",
                    "ProfileCard.tsx",
                ),
                original: "",
                updated: [
                    "export default function ProfileCard() {",
                    "    return <div>ProfileCard</div>;",
                    "}",
                    "",
                ].join("\n"),
                create: true,
            }],
            diagnostics: [],
        });
    });

    it("rejects non-PascalCase component names", () => {
        const result = createReactComponentExecutor.execute(
            createContext(),
            createReactComponentOperation("profileCard"),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics).toEqual([
            "Component name must be PascalCase: profileCard",
        ]);
    });

    it("rejects an existing component file", () => {
        const result = createReactComponentExecutor.execute(
            createContext({} as GraphNode),
            createReactComponentOperation("Button"),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics[0]).toContain(
            "Component file already exists",
        );
    });

    it("creates a component in an explicit project directory", () => {
        const result = createReactComponentExecutor.execute(
            createContext(),
            createReactComponentOperation("ProfileCard", "src/ui"),
        );

        expect(result.edits[0]?.path).toBe(path.resolve(
            "repo",
            "src",
            "ui",
            "ProfileCard.tsx",
        ));
    });

    it("creates a component with typed props", () => {
        const result = createReactComponentExecutor.execute(
            createContext(),
            createReactComponentOperation(
                "ProfileCard",
                "src/components",
                undefined,
                "title: string, count?: number",
            ),
        );

        expect(result).toMatchObject({
            success: true,
            diagnostics: [],
        });
        expect(result.edits[0]?.updated).toBe([
            "export interface ProfileCardProps {",
            "    title: string;",
            "    count?: number;",
            "}",
            "",
            "export default function ProfileCard({",
            "    title,",
            "    count,",
            "}: ProfileCardProps) {",
            "    return <div>ProfileCard</div>;",
            "}",
            "",
        ].join("\n"));
    });

    it("rejects invalid component props", () => {
        const result = createReactComponentExecutor.execute(
            createContext(),
            createReactComponentOperation(
                "ProfileCard",
                "src/components",
                undefined,
                "title: Record<string, string>",
            ),
        );

        expect(result).toMatchObject({
            success: false,
            edits: [],
            diagnostics: [
                "Invalid component prop: title: Record<string",
            ],
        });
    });

    it("does not render required props without values", () => {
        const parentPath = path.resolve("repo", "src", "App.tsx");
        const parentNode = {
            document: {
                file: { path: parentPath },
                content: "export default function App() { return <main />; }\n",
            },
        } as GraphNode;
        const result = createReactComponentExecutor.execute(
            createContext(
                undefined,
                [{ name: "App", file: parentPath }],
                parentNode,
            ),
            createReactComponentOperation(
                "ProfileCard",
                "src/components",
                "App",
                "title: string",
            ),
        );

        expect(result).toMatchObject({
            success: false,
            edits: [],
            diagnostics: [
                "Cannot render a component with required props without values.",
            ],
        });
    });

    it("renders typed prop values in a parent", () => {
        const parentPath = path.resolve("repo", "src", "App.tsx");
        const parentNode = {
            document: {
                file: { path: parentPath },
                content: "export default function App() { return <main />; }\n",
            },
        } as GraphNode;
        const result = createReactComponentExecutor.execute(
            createContext(
                undefined,
                [{ name: "App", file: parentPath }],
                parentNode,
            ),
            createReactComponentOperation(
                "ProfileCard",
                "src/components",
                "App",
                "title: string, count?: number",
                "title: 'Welcome', count: 2",
            ),
        );

        expect(result.success).toBe(true);
        expect(result.edits[1]?.updated).toContain(
            '<ProfileCard title="Welcome" count={2} />',
        );
    });

    it("rejects prop values with the wrong type", () => {
        const parentPath = path.resolve("repo", "src", "App.tsx");
        const parentNode = {
            document: {
                file: { path: parentPath },
                content: "export default function App() { return <main />; }\n",
            },
        } as GraphNode;
        const result = createReactComponentExecutor.execute(
            createContext(
                undefined,
                [{ name: "App", file: parentPath }],
                parentNode,
            ),
            createReactComponentOperation(
                "ProfileCard",
                "src/components",
                "App",
                "title: string",
                "title: 2",
            ),
        );

        expect(result).toMatchObject({
            success: false,
            edits: [],
            diagnostics: [
                "Component prop value type does not match title: expected string",
            ],
        });
    });

    it("imports and renders a component in an explicit parent", () => {
        const parentPath = path.resolve("repo", "src", "App.tsx");
        const parentNode = {
            document: {
                file: { path: parentPath },
                content: [
                    "export default function App() {",
                    "    return <main><h1>Home</h1></main>;",
                    "}",
                    "",
                ].join("\n"),
            },
        } as GraphNode;
        const result = createReactComponentExecutor.execute(
            createContext(
                undefined,
                [{ name: "App", file: parentPath }],
                parentNode,
            ),
            createReactComponentOperation(
                "ProfileCard",
                "src/components",
                "App",
            ),
        );

        expect(result.success).toBe(true);
        expect(result.edits).toHaveLength(2);
        expect(result.edits[1]).toMatchObject({
            path: parentPath,
            original: parentNode.document.content,
        });
        expect(result.edits[1]?.updated).toContain(
            'import ProfileCard from "./components/ProfileCard";',
        );
        expect(result.edits[1]?.updated).toContain("<ProfileCard />");
    });

    it("rejects a parent that already binds the component name", () => {
        const parentPath = path.resolve("repo", "src", "App.tsx");
        const parentNode = {
            document: {
                file: { path: parentPath },
                content: [
                    'import ProfileCard from "./legacy/ProfileCard";',
                    "",
                    "export default function App() { return <main />; }",
                    "",
                ].join("\n"),
            },
        } as GraphNode;
        const result = createReactComponentExecutor.execute(
            createContext(
                undefined,
                [{ name: "App", file: parentPath }],
                parentNode,
            ),
            createReactComponentOperation(
                "ProfileCard",
                "src/components",
                "App",
            ),
        );

        expect(result).toMatchObject({
            success: false,
            edits: [],
            diagnostics: [
                "Parent already declares a binding named ProfileCard.",
            ],
        });
    });

    it("rejects an ambiguous parent component", () => {
        const parentPath = path.resolve("repo", "src", "App.tsx");
        const parentNode = {
            document: {
                file: { path: parentPath },
                content: "export default function App() { return <main />; }\n",
            },
        } as GraphNode;
        const result = createReactComponentExecutor.execute(
            createContext(
                undefined,
                [
                    { name: "App", file: parentPath },
                    { name: "App", file: path.resolve("repo", "src", "Other.tsx") },
                ],
                parentNode,
            ),
            createReactComponentOperation(
                "ProfileCard",
                "src/components",
                "App",
            ),
        );

        expect(result).toMatchObject({
            success: false,
            edits: [],
            diagnostics: ["Parent component is ambiguous: App"],
        });
    });

    it("imports and renders a component in a default-exported arrow parent", () => {
        const parentPath = path.resolve("repo", "src", "App.tsx");
        const parentNode = {
            document: {
                file: { path: parentPath },
                content: [
                    "const App = () => {",
                    "    return <main><h1>Home</h1></main>;",
                    "};",
                    "",
                    "export default App;",
                    "",
                ].join("\n"),
            },
        } as GraphNode;
        const result = createReactComponentExecutor.execute(
            createContext(
                undefined,
                [{ name: "App", file: parentPath }],
                parentNode,
            ),
            createReactComponentOperation(
                "ProfileCard",
                "src/components",
                "App",
            ),
        );

        expect(result.success).toBe(true);
        expect(result.edits[1]?.updated).toContain("<ProfileCard />");
    });

    it("imports and renders a component in a named default-exported function", () => {
        const parentPath = path.resolve("repo", "src", "App.tsx");
        const parentNode = {
            document: {
                file: { path: parentPath },
                content: [
                    "function App() {",
                    "    return <main><h1>Home</h1></main>;",
                    "}",
                    "",
                    "export default App;",
                    "",
                ].join("\n"),
            },
        } as GraphNode;
        const result = createReactComponentExecutor.execute(
            createContext(
                undefined,
                [{ name: "App", file: parentPath }],
                parentNode,
            ),
            createReactComponentOperation(
                "ProfileCard",
                "src/components",
                "App",
            ),
        );

        expect(result.success).toBe(true);
        expect(result.edits[1]?.updated).toContain("<ProfileCard />");
    });

    it("imports and renders a component in an expression-bodied arrow parent", () => {
        const parentPath = path.resolve("repo", "src", "App.tsx");
        const parentNode = {
            document: {
                file: { path: parentPath },
                content: [
                    "const App = () => <main><h1>Home</h1></main>;",
                    "",
                    "export default App;",
                    "",
                ].join("\n"),
            },
        } as GraphNode;
        const result = createReactComponentExecutor.execute(
            createContext(
                undefined,
                [{ name: "App", file: parentPath }],
                parentNode,
            ),
            createReactComponentOperation(
                "ProfileCard",
                "src/components",
                "App",
            ),
        );

        expect(result.success).toBe(true);
        expect(result.edits[1]?.updated).toContain("<ProfileCard />");
    });

    it("imports and renders a component in a default-exported class parent", () => {
        const parentPath = path.resolve("repo", "src", "App.tsx");
        const parentNode = {
            document: {
                file: { path: parentPath },
                content: [
                    "export default class App {",
                    "    render() {",
                    "        return <main><h1>Home</h1></main>;",
                    "    }",
                    "}",
                    "",
                ].join("\n"),
            },
        } as GraphNode;
        const result = createReactComponentExecutor.execute(
            createContext(
                undefined,
                [{ name: "App", file: parentPath }],
                parentNode,
            ),
            createReactComponentOperation(
                "ProfileCard",
                "src/components",
                "App",
            ),
        );

        expect(result.success).toBe(true);
        expect(result.edits[1]?.updated).toContain("<ProfileCard />");
    });

    it("does not guess how to render into a non-JSX parent", () => {
        const parentPath = path.resolve("repo", "src", "App.tsx");
        const parentNode = {
            document: {
                file: { path: parentPath },
                content: "export default function App() {}\n",
            },
        } as GraphNode;
        const result = createReactComponentExecutor.execute(
            createContext(
                undefined,
                [{ name: "App", file: parentPath }],
                parentNode,
            ),
            createReactComponentOperation(
                "ProfileCard",
                "src/components",
                "App",
            ),
        );

        expect(result).toMatchObject({
            success: false,
            edits: [],
            diagnostics: ["Parent component must return JSX: App"],
        });
    });

    it("rejects a directory outside the project", () => {
        const result = createReactComponentExecutor.execute(
            createContext(),
            createReactComponentOperation("ProfileCard", "../outside"),
        );

        expect(result.success).toBe(false);
        expect(result.diagnostics).toEqual([
            "Component directory must stay inside the project: ../outside",
        ]);
    });

    it("is registered by the MERN plugin", async () => {
        const fixtureRoot = path.resolve(
            path.dirname(fileURLToPath(import.meta.url)),
            "../../../../..",
            "tests",
            "fixtures",
            "react-basic",
        );
        const engine = await createForgeEngine(
            fixtureRoot,
            [mernPlugin],
        );

        const result = engine.execute(
            createReactComponentOperation("ProfileCard"),
        );

        expect(result.success).toBe(true);
        expect(result.edits).toHaveLength(1);
        expect(result.edits[0]?.create).toBe(true);
    });
});
