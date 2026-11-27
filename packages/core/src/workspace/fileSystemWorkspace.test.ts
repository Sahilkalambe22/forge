import {
    mkdtemp,
    readFile,
    rm,
    stat,
    writeFile,
} from "node:fs/promises";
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

    it("does not overwrite an existing file during creation", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const file = path.join(directory, "Component.tsx");

        await writeFile(file, "existing", "utf8");

        try {
            await expect(
                new FileSystemWorkspace().apply([
                    {
                        path: file,
                        original: "",
                        updated: "new component",
                        create: true,
                    },
                ]),
            ).rejects.toThrow();

            expect(await readFile(file, "utf8")).toBe("existing");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("creates a new file exclusively", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const file = path.join(directory, "Component.tsx");

        try {
            const result = await new FileSystemWorkspace().apply([
                {
                    path: file,
                    original: "",
                    updated: "export default function Component() {}\n",
                    create: true,
                },
            ]);

            expect(result.applied).toBe(1);
            expect(await readFile(file, "utf8"))
                .toBe("export default function Component() {}\n");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("creates missing parent directories for a new file", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const file = path.join(
            directory,
            "src",
            "components",
            "Component.tsx",
        );

        try {
            await new FileSystemWorkspace().apply([
                {
                    path: file,
                    original: "",
                    updated: "export default function Component() {}\n",
                    create: true,
                },
            ]);

            expect(await readFile(file, "utf8"))
                .toBe("export default function Component() {}\n");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("removes directories it created when a later edit fails", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const generatedDirectory = path.join(directory, "src", "components");
        const file = path.join(generatedDirectory, "Component.tsx");

        try {
            await expect(
                new FileSystemWorkspace().apply([
                    {
                        path: file,
                        original: "",
                        updated: "export default function Component() {}\n",
                        create: true,
                    },
                    {
                        path: directory,
                        original: "",
                        updated: "cannot write to a directory",
                    },
                ]),
            ).rejects.toThrow();

            await expect(stat(generatedDirectory)).rejects.toThrow();
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });
});
