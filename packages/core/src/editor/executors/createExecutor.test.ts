// path: packages\core\src\editor\executors\createExecutor.test.ts
import { describe, expect, it } from "vitest";

import { CreateExecutor } from "./createExecutor.js";
import type { ExecutionContext } from "../context.js";

function createExecutor() {
    const context = {
        projectRoot: "/project",
    } as ExecutionContext;

    return new CreateExecutor(context);
}

describe("CreateExecutor", () => {
    it("creates a file edit from a relative path", () => {
        const executor = createExecutor();

        const result = executor.execute({
            kind: "create",
            data: {
                path: "src/components/App.tsx",
                content: "export default function App() {}",
            },
        });

        expect(result.success).toBe(true);
        expect(result.edits).toHaveLength(1);

        expect(result.edits[0]).toEqual({
            path: expect.stringMatching(
                /src[\\/]components[\\/]App\.tsx$/,
            ),
            original: "",
            updated: "export default function App() {}",
            create: true,
        });
    });

    it("rejects absolute paths", () => {
        const executor = createExecutor();

        const result = executor.execute({
            kind: "create",
            data: {
                path: "/outside/App.tsx",
                content: "",
            },
        });

        expect(result.success).toBe(false);
        expect(result.edits).toHaveLength(0);
    });

    it("rejects paths that traverse outside the project", () => {
        const executor = createExecutor();

        const result = executor.execute({
            kind: "create",
            data: {
                path: "../outside/App.tsx",
                content: "",
            },
        });

        expect(result.success).toBe(false);
        expect(result.edits).toHaveLength(0);
    });
});