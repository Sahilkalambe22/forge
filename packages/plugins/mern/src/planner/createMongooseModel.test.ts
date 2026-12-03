import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { createForgeEngine } from "../../../../core/src/engine/index.js";
import { mernPlugin } from "../plugin.js";

describe("createMongooseModelPlanner", () => {
    it("plans model creation", async () => {
        const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..", "tests", "fixtures", "react-basic");
        const engine = await createForgeEngine(root, [mernPlugin]);
        const result = await engine.run({
            intent: "create",
            target: { type: "model", name: "User" },
        });

        expect(result.success).toBe(true);
        expect(result.edits).toHaveLength(1);
        expect(result.edits[0]?.create).toBe(true);
    });

    it("plans model fields", async () => {
        const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..", "tests", "fixtures", "react-basic");
        const engine = await createForgeEngine(root, [mernPlugin]);
        const result = await engine.run({
            intent: "create",
            target: { type: "model", name: "User" },
            parameters: { fields: "email: string required" },
        });

        expect(result.success).toBe(true);
        expect(result.edits[0]?.updated).toContain("email: { type: String, required: true }");
    });
});
