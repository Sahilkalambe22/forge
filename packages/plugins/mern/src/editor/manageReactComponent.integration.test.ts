// path: packages\plugins\mern\src\editor\manageReactComponent.integration.test.ts


import {
    access,
    mkdtemp,
    mkdir,
    readFile,
    rm,
    writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { createForgeEngine } from "../../../../core/src/engine/index.js";
import { mernPlugin } from "../plugin.js";

describe("React component management integration", () => {
    let projectRoot: string | undefined;

    afterEach(async () => {
        if (projectRoot) {
            await rm(projectRoot, {
                recursive: true,
                force: true,
            });

            projectRoot = undefined;
        }
    });

    it("moves a component and updates its importing files", async () => {
        projectRoot = await mkdtemp(
            path.join(tmpdir(), "forge-move-component-"),
        );

        const componentsDirectory = path.join(
            projectRoot,
            "src",
            "components",
        );

        await mkdir(componentsDirectory, { recursive: true });

        await writeFile(
            path.join(projectRoot, "package.json"),
            JSON.stringify({
                name: "forge-move-component-test",
                version: "1.0.0",
                dependencies: {
                    react: "^19.0.0",
                },
            }),
        );

        const sourcePath = path.join(
            componentsDirectory,
            "Card.tsx",
        );

        const importerPath = path.join(
            projectRoot,
            "src",
            "App.tsx",
        );

        const destinationPath = path.join(
            projectRoot,
            "src",
            "ui",
            "Card.tsx",
        );

        await writeFile(
            sourcePath,
            [
                "export default function Card() {",
                "    return <div>Card</div>;",
                "}",
            ].join("\n"),
        );

        await writeFile(
            importerPath,
            [
                'import Card from "./components/Card";',
                "",
                "export default function App() {",
                "    return <Card />;",
                "}",
            ].join("\n"),
        );

        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const result = await engine.run({
            intent: "move",
            target: {
                type: "component",
                name: "Card",
            },
            parameters: {
                destination: "src/ui",
            },
        });

        expect(result.success).toBe(true);
        expect(result.operations).toHaveLength(1);
        expect(result.edits).toHaveLength(3);
        expect(result.diagnostics).toHaveLength(0);

        const applied = await engine.apply(result);

        expect(applied.workspace.applied).toBe(3);

        // The original file should no longer exist.
        await expect(access(sourcePath)).rejects.toThrow();

        // The component should exist at its new location.
        const movedSource = await readFile(
            destinationPath,
            "utf8",
        );

        expect(movedSource).toContain("function Card");

        // The importing file should use the new path.
        const updatedImporter = await readFile(
            importerPath,
            "utf8",
        );

        expect(updatedImporter).toContain(
            'import Card from "./ui/Card";',
        );

        expect(updatedImporter).not.toContain(
            "./components/Card",
        );

        // Rebuild repository intelligence and verify discovery.
        const rebuiltEngine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const movedComponent = rebuiltEngine.intelligence.entities
            .findByType("component")
            .find((entity) => entity.name === "Card");

        expect(movedComponent).toBeDefined();
        expect(movedComponent?.file).toBe(
        destinationPath.replace(/\\/g, "/"),
    );
    });


    it("deletes an unused component through the engine and workspace", async () => {
        projectRoot = await mkdtemp(
            path.join(tmpdir(), "forge-delete-component-"),
        );

        const componentsDirectory = path.join(
            projectRoot,
            "src",
            "components",
        );

        await mkdir(componentsDirectory, { recursive: true });

        await writeFile(
            path.join(projectRoot, "package.json"),
            JSON.stringify({
                name: "forge-delete-component-test",
                version: "1.0.0",
                dependencies: {
                    react: "^19.0.0",
                },
            }),
        );

        const sourcePath = path.join(
            componentsDirectory,
            "Card.tsx",
        );

        await writeFile(
            sourcePath,
            [
                "export default function Card() {",
                "    return <div>Card</div>;",
                "}",
            ].join("\n"),
        );

        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const result = await engine.run({
            intent: "delete",
            target: {
                type: "component",
                name: "Card",
            },
        });

        expect(result.success).toBe(true);
        expect(result.operations).toHaveLength(1);
        expect(result.edits).toHaveLength(1);
        expect(result.diagnostics).toHaveLength(0);

        const applied = await engine.apply(result);

        expect(applied.workspace.applied).toBe(1);

        // The component file should no longer exist.
        await expect(access(sourcePath)).rejects.toThrow();

        // Rebuild repository intelligence and verify the component is gone.
        const rebuiltEngine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const components = rebuiltEngine.intelligence.entities
            .findByType("component");

        expect(components).toHaveLength(0);
    });


    it("updates re-export paths when moving a component", async () => {
        projectRoot = await mkdtemp(
            path.join(tmpdir(), "forge-move-reexport-"),
        );

        const componentsDirectory = path.join(
            projectRoot,
            "src",
            "components",
        );

        await mkdir(componentsDirectory, { recursive: true });

        await writeFile(
            path.join(projectRoot, "package.json"),
            JSON.stringify({
                name: "forge-move-reexport-test",
                version: "1.0.0",
                dependencies: {
                    react: "^19.0.0",
                },
            }),
        );

        const sourcePath = path.join(
            componentsDirectory,
            "Card.tsx",
        );

        const indexPath = path.join(
            projectRoot,
            "src",
            "index.ts",
        );

        await writeFile(
            sourcePath,
            "export default function Card() { return <div />; }\n",
        );

        await writeFile(
            indexPath,
            'export { default as Card } from "./components/Card";\n',
        );

        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const result = await engine.run({
            intent: "move",
            target: {
                type: "component",
                name: "Card",
            },
            parameters: {
                destination: "src/ui",
            },
        });

        expect(result.success).toBe(true);

        const applied = await engine.apply(result);

        expect(applied.workspace.applied).toBe(3);

        const updatedIndex = await readFile(indexPath, "utf8");

        expect(updatedIndex).toContain(
            'export { default as Card } from "./ui/Card";',
        );
    });


});
