// path: packages/core/src/loader/loader.test.ts

import {
    mkdtemp,
    rm,
    writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
} from "vitest";

import { loadDocument } from "./loader.js";
import type { SourceFile } from "../shared/types.js";

describe("loadDocument", () => {
    let root: string;
    let file: SourceFile;

    beforeEach(async () => {
        root = await mkdtemp(
            path.join(os.tmpdir(), "forge-loader-"),
        );

        const filePath = path.join(root, "app.ts");

        await writeFile(filePath, "const value = 1;");

        file = {
            path: filePath,
            relativePath: "app.ts",
            extension: ".ts",
            size: Buffer.byteLength("const value = 1;", "utf8"),
        };
    });

    afterEach(async () => {
        await rm(root, { recursive: true, force: true });
    });

    it("loads content from disk when no overlay is provided", async () => {
        const document = await loadDocument(file);

        expect(document.content).toBe("const value = 1;");
        expect(document.language).toBeDefined();
    });

    it("loads virtual content from the overlay", async () => {
        const overlay = new Map([
            [file.path, "const value = 2;"],
        ]);

        const document = await loadDocument(file, overlay);

        expect(document.content).toBe("const value = 2;");
    });

    it("supports empty virtual content", async () => {
        const overlay = new Map([
            [file.path, ""],
        ]);

        const document = await loadDocument(file, overlay);

        expect(document.content).toBe("");
    });

    it("rejects files marked as deleted in the overlay", async () => {
        const overlay = new Map([
            [file.path, null],
        ]);

        await expect(
            loadDocument(file, overlay),
        ).rejects.toThrow();
    });
});