import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { createForgeEngine } from "../../../../core/src/engine/index.js";
import { TestWorkspace } from "../../../../core/src/workspace/test-workspace.js";
import { mernPlugin } from "../plugin.js";

describe("createReactComponentPlanner", () => {
    it("plans and applies a React component creation", async () => {
        const fixtureRoot = path.resolve(
            path.dirname(fileURLToPath(import.meta.url)),
            "../../../../..",
            "tests",
            "fixtures",
            "react-basic",
        );
        const workspace = new TestWorkspace();
        const engine = await createForgeEngine(
            fixtureRoot,
            [mernPlugin],
            workspace,
        );

        const preview = await engine.run({
            intent: "create",
            target: {
                type: "component",
                name: "ProfileCard",
            },
        });

        expect(preview.success).toBe(true);
        expect(preview.workspace.applied).toBe(0);
        expect(preview.edits).toHaveLength(1);
        expect(preview.edits[0]?.create).toBe(true);

        const applied = await engine.apply(preview);

        expect(applied.workspace.applied).toBe(1);
        expect(workspace.appliedEdits).toEqual(preview.edits);
    });

    it("plans an explicit component directory", async () => {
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

        const preview = await engine.run({
            intent: "create",
            target: {
                type: "component",
                name: "ProfileCard",
            },
            parameters: {
                directory: "src/components",
            },
        });

        expect(preview.success).toBe(true);
        expect(preview.edits[0]?.path).toBe(path.join(
            fixtureRoot,
            "src",
            "components",
            "ProfileCard.tsx",
        ));
    });

    it("plans an explicit parent component", async () => {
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

        expect(engine.plan({
            intent: "create",
            target: {
                type: "component",
                name: "ProfileCard",
            },
            parameters: {
                parent: "App",
            },
        })).toEqual([{
            kind: "create",
            data: {
                type: "react-component",
                name: "ProfileCard",
                directory: "src/components",
                parent: "App",
            },
        }]);
    });

    it("plans typed component props", async () => {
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

        expect(engine.plan({
            intent: "create",
            target: {
                type: "component",
                name: "ProfileCard",
            },
            parameters: {
                props: "title: string",
            },
        })[0]).toMatchObject({
            data: {
                props: "title: string",
            },
        });
    });

    it("plans component prop values", async () => {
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

        expect(engine.plan({
            intent: "create",
            target: {
                type: "component",
                name: "ProfileCard",
            },
            parameters: {
                props: "title: string",
                values: "title: 'Welcome'",
            },
        })[0]).toMatchObject({
            data: {
                values: "title: 'Welcome'",
            },
        });
    });
});
