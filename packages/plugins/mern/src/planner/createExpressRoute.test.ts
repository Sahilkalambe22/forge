import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { createForgeEngine } from "../../../../core/src/engine/index.js";
import { mernPlugin } from "../plugin.js";

describe("createExpressRoutePlanner", () => {
    it("plans an Express route creation", async () => {
        const root = path.resolve(
            path.dirname(fileURLToPath(import.meta.url)),
            "../../../../..",
            "tests",
            "fixtures",
            "react-basic",
        );
        const engine = await createForgeEngine(root, [mernPlugin]);
        const result = await engine.run({
            intent: "create",
            target: { type: "route", name: "users" },
        });

        expect(result.success).toBe(true);
        expect(result.edits).toHaveLength(2);
        expect(result.edits.every((edit) => edit.create)).toBe(true);
    });
});
