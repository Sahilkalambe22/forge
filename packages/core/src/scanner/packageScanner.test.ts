// path: packages/core/src/scanner/packageScanner.test.ts

import {
    mkdtemp,
    mkdir,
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

import { scanPackageJson } from "./packageScanner.js";
import type { SourceFile } from "../shared/types.js";
import { normalizePath } from "../shared/index.js";

describe("scanPackageJson", () => {
    let root: string;

    beforeEach(async () => {
        root = await mkdtemp(
            path.join(os.tmpdir(), "forge-scanner-"),
        );

        await writeFile(
            path.join(root, "package.json"),
            JSON.stringify({
                name: "original-project",
                dependencies: { react: "^18.0.0" },
            }),
        );
    });

    afterEach(async () => {
        await rm(root, { recursive: true, force: true });
    });

    it("reads the root manifest from disk without an overlay", async () => {
        const info = await scanPackageJson(root);

        expect(info.name).toBe("original-project");
        expect(info.dependencies.react).toBe("^18.0.0");
    });

    it("uses the overlay version of the root manifest", async () => {
        const packagePath = normalizePath(
            path.join(root, "package.json"),
        );

        const overlay = new Map([
            [
                packagePath,
                JSON.stringify({
                    name: "virtual-project",
                    dependencies: { express: "^5.0.0" },
                }),
            ],
        ]);

        const info = await scanPackageJson(root, [], overlay);

        expect(info.name).toBe("virtual-project");
        expect(info.dependencies).toEqual({
            express: "^5.0.0",
        });
    });

    it("uses overlay content for nested package manifests", async () => {
        const nestedPath = path.join(
            root,
            "packages",
            "app",
            "package.json",
        );

        await mkdir(path.dirname(nestedPath), {
            recursive: true,
        });

        await writeFile(
            nestedPath,
            JSON.stringify({ main: "original.js" }),
        );

        const sourceFiles: SourceFile[] = [
            {
                path: nestedPath,
                relativePath: "packages/app/package.json",
                extension: ".json",
                size: 0,
            },
        ];

        const overlay = new Map([
            [
                normalizePath(nestedPath),
                JSON.stringify({ main: "virtual.js" }),
            ],
        ]);

        const info = await scanPackageJson(
            root,
            sourceFiles,
            overlay,
        );

        expect(info.packageManifests).toContainEqual({
            relativePath: "packages/app/package.json",
            main: "virtual.js",
        });
    });

    it("rejects a deleted root package manifest", async () => {
        const packagePath = normalizePath(
            path.join(root, "package.json"),
        );
        const overlay = new Map([[packagePath, null]]);

        await expect(
            scanPackageJson(root, [], overlay),
        ).rejects.toThrow();
    });
});