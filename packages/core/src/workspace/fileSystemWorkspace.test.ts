import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { FileSystemWorkspace } from "./fileSystemWorkspace.js";

describe("FileSystemWorkspace", () => {
    it("restores completed edits when a later write fails", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const file = path.join(directory, "example.ts");

        await writeFile(file, "before", "utf8");

        try {
            await expect(
                new FileSystemWorkspace().apply([
                    {
                        path: file,
                        original: "before",
                        updated: "after",
                    },
                    {
                        path: directory,
                        original: "",
                        updated: "cannot write to a directory",
                    },
                ]),
            ).rejects.toThrow();

            expect(await readFile(file, "utf8")).toBe("before");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });
});
