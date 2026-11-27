import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { validateProject } from "../validateProject.js";

describe("validateProject", () => {
    it("runs the declared typecheck and test scripts", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-cli-validation-"),
        );

        await writeFile(
            path.join(directory, "package.json"),
            JSON.stringify({
                scripts: {
                    typecheck: "node --version",
                    test: "node --version",
                },
            }),
            "utf8",
        );

        try {
            await expect(validateProject(directory)).resolves.toBe(true);
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });
});
