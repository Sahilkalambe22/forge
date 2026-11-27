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
): ExecutionContext {
    return {
        projectRoot: "repo",
        resolver: {} as ExecutionContext["resolver"],
        intelligence: {
            findFile: () => existingFile,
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
