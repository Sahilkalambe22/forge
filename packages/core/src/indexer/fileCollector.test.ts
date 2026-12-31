// path: packages/core/src/indexer/fileCollector.test.ts

import {
    mkdtemp,
    mkdir,
    rm,
    writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { collectFiles } from "./fileCollector.js";
import { normalizePath } from "../shared/index.js";

describe("collectFiles", () => {
    let root: string;

    beforeEach(async () => {
        root = await mkdtemp(
            path.join(os.tmpdir(), "forge-indexer-"),
        );
    });

    afterEach(async () => {
        await rm(root, { recursive: true, force: true });
    });

    it("collects files from the repository", async () => {
        await mkdir(path.join(root, "src"));
        await writeFile(
            path.join(root, "src", "app.ts"),
            "const app = true;",
        );

        const files = await collectFiles(root);

        expect(files.map(file => file.relativePath))
            .toContain("src/app.ts");
    });

    it("uses overlay content when calculating file size", async () => {
        const filePath = path.join(root, "app.ts");

        await writeFile(filePath, "original");

        const overlay = new Map([
            [filePath, "updated content"],
        ]);

        const files = await collectFiles(root, overlay);

        const file = files.find(
            item => item.relativePath === "app.ts",
        );

        expect(file).toBeDefined();
        expect(file?.size).toBe(
            Buffer.byteLength("updated content", "utf8"),
        );
    });

    it("includes new files and excludes deleted files", async () => {
        const deletedPath = path.join(root, "deleted.ts");
        const createdPath = path.join(root, "created.ts");

        await writeFile(deletedPath, "remove me");

        const overlay = new Map([
            [deletedPath, null],
            [createdPath, "created virtually"],
        ]);

        const files = await collectFiles(root);
        // The overlay-aware implementation should receive the overlay.
        const overlayFiles = await collectFiles(root, overlay);

        expect(files.map(file => file.relativePath))
            .toContain("deleted.ts");

        expect(overlayFiles.map(file => file.relativePath))
            .not.toContain("deleted.ts");

        expect(overlayFiles.map(file => file.relativePath))
            .toContain("created.ts");
    });


    it("rejects overlay paths outside the repository", async () => {
        const outsidePath = path.join(root, "..", "outside.ts");

        const overlay = new Map([
            [outsidePath, "outside content"],
        ]);

        await expect(
            collectFiles(root, overlay),
        ).rejects.toThrow("outside the repository");
    });

    it("rejects overlay paths targeting the repository root", async () => {
        const overlay = new Map([
            [root, "invalid content"],
        ]);

        await expect(
            collectFiles(root, overlay),
        ).rejects.toThrow("outside the repository");
    });

    it("rejects duplicate normalized overlay paths", async () => {
        const filePath = path.join(root, "created.ts");

        // Keep the raw path different until collectFiles normalizes it.
        const alternatePath = `${root}\\src\\..\\created.ts`;

        const overlay = new Map([
            [filePath, "first"],
            [alternatePath, "second"],
        ]);

        expect(overlay.size).toBe(2);

        await expect(
            collectFiles(root, overlay),
        ).rejects.toThrow("Duplicate overlay path");
    });

    it("ignores virtual files inside ignored directories", async () => {
        const ignoredPath = path.join(
            root,
            "node_modules",
            "virtual.ts",
        );

        const overlay = new Map([
            [ignoredPath, "ignored content"],
        ]);

        const files = await collectFiles(root, overlay);

        expect(files.map(file => file.path))
            .not.toContain(normalizePath(ignoredPath));
    });

});