// path: packages/core/src/engine/tests/builder.test.ts

import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { it } from "vitest";

import { createForgeEngine } from "../builder.js";

async function main(): Promise<void> {
    const engine = await createForgeEngine(
        path.resolve(
            path.dirname(fileURLToPath(import.meta.url)),
            "../../../../..",
            "tests/fixtures/react-basic",
        ),
    );

    assert.ok(engine);

    console.log("Engine builder test passed");
}

it("builds an engine", main);
