// path: packages/core/src/repository/builder.test.ts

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

import { buildRepository } from "./builder.js";
import {
    ExtensionRegistry,
    PluginManager,
} from "../pluginManager/index.js";
import { mernPlugin } from "../../../plugins/mern/src/index.js";
import { normalizePath } from "../shared/index.js";

describe("buildRepository with virtual overlay", () => {
    let root: string;
    let registry: ExtensionRegistry;
    let pluginManager: PluginManager;

    beforeEach(async () => {
        root = await mkdtemp(
            path.join(os.tmpdir(), "forge-repository-"),
        );

        await mkdir(path.join(root, "src"));

        await writeFile(
            path.join(root, "package.json"),
            JSON.stringify({
                name: "original-project",
                dependencies: {
                    react: "^18.0.0",
                },
            }),
        );

        await writeFile(
            path.join(root, "src", "App.jsx"),
            "export default function App() { return <div />; }",
        );

        registry = new ExtensionRegistry();
        pluginManager = new PluginManager(registry);

        pluginManager.register(mernPlugin);
        await pluginManager.activate();
    });

    afterEach(async () => {
        await pluginManager.deactivate();

        await rm(root, {
            recursive: true,
            force: true,
        });
    });

    it("builds the repository using virtual manifest and source files", async () => {
        const virtualFilePath = path.join(
            root,
            "src",
            "Virtual.jsx",
        );

        const overlay = new Map([
            [
                normalizePath(path.join(root, "package.json")),
                JSON.stringify({
                    name: "virtual-project",
                    dependencies: {
                        react: "^19.0.0",
                    },
                }),
            ],
            [
                normalizePath(virtualFilePath),
                "export default function Virtual() { return <main />; }",
            ],
        ]);

        const repository = await buildRepository(
            registry,
            root,
            overlay,
        );

        expect(repository.project.name).toBe("virtual-project");
        expect(repository.graph.getStats().nodeCount).toBeGreaterThan(0);
    });

    it("does not include files deleted in the virtual overlay", async () => {
        const appPath = path.join(root, "src", "App.jsx");

        const overlay = new Map([
            [normalizePath(appPath), null],
        ]);

        const repository = await buildRepository(
            registry,
            root,
            overlay,
        );

        expect(repository.graph.getStats().nodeCount).toBe(0);
    });
});