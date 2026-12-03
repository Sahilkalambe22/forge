import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { createForgeEngine } from "../../../../core/src/engine/index.js";
import { mernPlugin } from "../plugin.js";

const fixtureRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../../../..",
    "tests",
    "fixtures",
    "react-basic",
);

describe("manageReactComponentPlanner", () => {
    it("adds a typed prop to a component", async () => {
        const engine = await createForgeEngine(fixtureRoot, [mernPlugin]);
        const result = await engine.run({
            intent: "update",
            target: { type: "component", name: "Button" },
            parameters: { prop: "status: string" },
        });

        expect(result.success).toBe(true);
        expect(result.edits).toHaveLength(1);
        expect(result.edits[0]?.updated).toContain("export interface ButtonProps");
        expect(result.edits[0]?.updated).toContain("status: string;");
    });

    it("moves a standalone component and rewrites its imports", async () => {
        const engine = await createForgeEngine(fixtureRoot, [mernPlugin]);
        const result = await engine.run({
            intent: "move",
            target: { type: "component", name: "Button" },
            parameters: { destination: "src/ui" },
        });

        expect(result.success).toBe(true);
        expect(result.edits.some(
            (edit) => edit.create && edit.path.endsWith("src\\ui\\Button.tsx"),
        )).toBe(true);
        expect(result.edits.some((edit) => edit.delete)).toBe(true);
        expect(result.edits.some(
            (edit) => edit.updated.includes('from "./ui/Button"'),
        )).toBe(true);
    });
});
