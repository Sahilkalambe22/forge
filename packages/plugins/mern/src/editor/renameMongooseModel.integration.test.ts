// path: packages\plugins\mern\src\editor\renameMongooseModel.integration.test.ts

import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { createForgeEngine } from "../../../../core/src/engine/index.js";
import { mernPlugin } from "../plugin.js";

async function createMongooseProject(): Promise<string> {
    const root = await mkdtemp(
        path.join(tmpdir(), "forge-mongoose-rename-test-"),
    );

    await mkdir(path.join(root, "src", "models"), {
        recursive: true,
    });

    await writeFile(
        path.join(root, "package.json"),
        JSON.stringify({
            name: "forge-mongoose-rename-test",
            version: "1.0.0",
            dependencies: {
                mongoose: "^8.0.0",
            },
        }),
    );

    return root;
}

describe("Mongoose model rename integration", () => {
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

    it("renames a Mongoose model, schema, registration, and consumers", async () => {
        projectRoot = await createMongooseProject();

        const modelsDirectory = path.join(
            projectRoot,
            "src",
            "models",
        );

        await writeFile(
            path.join(modelsDirectory, "User.ts"),
            [
                'import mongoose from "mongoose";',
                "",
                "const UserSchema = new mongoose.Schema({",
                "    email: { type: String, required: true },",
                "});",
                "",
                'const User = mongoose.model("User", UserSchema);',
                "",
                "export default User;",
            ].join("\n"),
        );

        await writeFile(
            path.join(projectRoot, "src", "userService.ts"),
            [
                'import User from "./models/User";',
                "",
                "export async function findUser(id: string) {",
                "    return User.findById(id);",
                "}",
            ].join("\n"),
        );

        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const user = engine.intelligence.entities.findOneByName(
            "model",
            "User",
        );

        expect(user).toBeDefined();
        expect(
            engine.intelligence.entities.findReferences(user!.id),
        ).toHaveLength(1);

        const result = await engine.run({
            intent: "rename",
            target: {
                type: "model",
                name: "User",
            },
            parameters: {
                newName: "Customer",
            },
        });

        expect(
            result.success,
            result.diagnostics.join("\n"),
        ).toBe(true);
        expect(result.edits).toHaveLength(2);

        const modelEdit = result.edits.find(
            edit => edit.path.replaceAll("\\", "/").endsWith(
                "/src/models/User.ts",
            ),
        );

        const consumerEdit = result.edits.find(edit =>
            edit.path.endsWith("userService.ts"),
        );

        expect(modelEdit?.updated).toContain("const CustomerSchema");
        expect(modelEdit?.updated).toContain(
            'const Customer = mongoose.model("Customer", CustomerSchema)',
        );
        expect(modelEdit?.updated).toContain("export default Customer");
        expect(consumerEdit?.updated).toContain(
            'import Customer from "./models/User"',
        );
        expect(consumerEdit?.updated).toContain(
            "return Customer.findById(id)",
        );

        const applied = await engine.apply(result);

        expect(applied.workspace.applied).toBe(2);

        const modelSource = await readFile(
            path.join(modelsDirectory, "User.ts"),
            "utf8",
        );

        const consumerSource = await readFile(
            path.join(projectRoot, "src", "userService.ts"),
            "utf8",
        );

        expect(modelSource).toContain(
            'const Customer = mongoose.model("Customer", CustomerSchema)',
        );

        expect(consumerSource).toContain(
            "return Customer.findById(id)",
        );

        expect(
            engine.intelligence.entities.findOneByName(
                "model",
                "Customer",
            ),
        ).toBeDefined();

        expect(
            engine.intelligence.entities.findOneByName(
                "model",
                "User",
            ),
        ).toBeUndefined();
    });

    it("renames a model registered with an imported model function", async () => {
        projectRoot = await createMongooseProject();

        const modelPath = path.join(
            projectRoot,
            "src",
            "models",
            "User.ts",
        );

        await writeFile(
            modelPath,
            [
                'import { Schema, model } from "mongoose";',
                "",
                "const UserSchema = new Schema({});",
                'const User = model("User", UserSchema);',
                "",
                "export default User;",
            ].join("\n"),
        );

        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const result = await engine.run({
            intent: "rename",
            target: {
                type: "model",
                name: "User",
            },
            parameters: {
                newName: "Customer",
            },
        });

        expect(
            result.success,
            result.diagnostics.join("\n"),
        ).toBe(true);

        const applied = await engine.apply(result);

        expect(applied.workspace.applied).toBe(1);

        expect(
            await readFile(modelPath, "utf8"),
        ).toContain(
            'const Customer = model("Customer", CustomerSchema)',
        );
    });

    it("rejects a model name already used by another Mongoose model", async () => {
        projectRoot = await createMongooseProject();

        const modelsDirectory = path.join(
            projectRoot,
            "src",
            "models",
        );

        await writeFile(
            path.join(modelsDirectory, "User.ts"),
            [
                'import { Schema, model } from "mongoose";',
                "",
                "const UserSchema = new Schema({});",
                'const User = model("User", UserSchema);',
                "",
                "export default User;",
            ].join("\n"),
        );

        await writeFile(
            path.join(modelsDirectory, "Customer.ts"),
            [
                'import { Schema, model } from "mongoose";',
                "",
                "const CustomerSchema = new Schema({});",
                'const Customer = model("Customer", CustomerSchema);',
                "",
                "export default Customer;",
            ].join("\n"),
        );

        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const result = await engine.run({
            intent: "rename",
            target: {
                type: "model",
                name: "User",
            },
            parameters: {
                newName: "Customer",
            },
        });

        expect(result).toMatchObject({
            success: false,
            edits: [],
            diagnostics: [
                "Mongoose model already exists: Customer",
            ],
        });
    });

    it("rejects an ambiguous Mongoose model registration", async () => {
        projectRoot = await createMongooseProject();

        await writeFile(
            path.join(projectRoot, "src", "models", "User.ts"),
            [
                'import { Schema, model } from "mongoose";',
                "",
                "const UserSchema = new Schema({});",
                "const LegacyUserSchema = new Schema({});",
                'const User = model("User", UserSchema);',
                'model("User", LegacyUserSchema);',
                "",
                "export default User;",
            ].join("\n"),
        );

        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const result = await engine.run({
            intent: "rename",
            target: {
                type: "model",
                name: "User",
            },
            parameters: {
                newName: "Customer",
            },
        });

        expect(result).toMatchObject({
            success: false,
            edits: [],
            diagnostics: [
                'Expected one Mongoose model registration for "User", found 2.',
            ],
        });
    });

    it("renames named model imports and their cross-file references", async () => {
        projectRoot = await createMongooseProject();

        const modelsDirectory = path.join(
            projectRoot,
            "src",
            "models",
        );

        await writeFile(
            path.join(modelsDirectory, "User.ts"),
            [
                'import { Schema, model } from "mongoose";',
                "",
                "const UserSchema = new Schema({});",
                'const User = model("User", UserSchema);',
                "",
                "export { User };",
            ].join("\n"),
        );

        await writeFile(
            path.join(projectRoot, "src", "userService.ts"),
            [
                'import { User } from "./models/User";',
                "",
                "export async function findUser(id: string) {",
                "    return User.findById(id);",
                "}",
            ].join("\n"),
        );

        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const result = await engine.run({
            intent: "rename",
            target: {
                type: "model",
                name: "User",
            },
            parameters: {
                newName: "Customer",
            },
        });

        expect(
            result.success,
            result.diagnostics.join("\n"),
        ).toBe(true);

        const modelEdit = result.edits.find(edit =>
            edit.path.replaceAll("\\", "/").endsWith(
                "/src/models/User.ts",
            ),
        );

        const consumerEdit = result.edits.find(edit =>
            edit.path.endsWith("userService.ts"),
        );

        expect(modelEdit?.updated).toContain(
            'const Customer = model("Customer", CustomerSchema)',
        );

        expect(modelEdit?.updated).toContain(
            "export { Customer }",
        );

        expect(consumerEdit?.updated).toContain(
            'import { Customer } from "./models/User"',
        );

        expect(consumerEdit?.updated).toContain(
            "return Customer.findById(id)",
        );

        const applied = await engine.apply(result);

        expect(applied.workspace.applied).toBe(2);

        expect(
            await readFile(
                path.join(modelsDirectory, "User.ts"),
                "utf8",
            ),
        ).toContain("export { Customer }");

        expect(
            await readFile(
                path.join(projectRoot, "src", "userService.ts"),
                "utf8",
            ),
        ).toContain("return Customer.findById(id)");
    });

    it("rejects renaming when no Mongoose model registration exists", async () => {
        projectRoot = await createMongooseProject();

        await writeFile(
            path.join(projectRoot, "src", "models", "User.ts"),
            [
                'import { Schema } from "mongoose";',
                "",
                "const UserSchema = new Schema({});",
                "",
                "export default UserSchema;",
            ].join("\n"),
        );

        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        await expect(
            engine.run({
                intent: "rename",
                target: {
                    type: "model",
                    name: "User",
                },
                parameters: {
                    newName: "Customer",
                },
            }),
        ).rejects.toThrow('Unable to find model "User".');
    });

    it("rejects renaming when the schema identifier already exists", async () => {
        projectRoot = await createMongooseProject();

        await writeFile(
            path.join(projectRoot, "src", "models", "User.ts"),
            [
                'import { Schema, model } from "mongoose";',
                "",
                "const UserSchema = new Schema({});",
                "const CustomerSchema = new Schema({});",
                'const User = model("User", UserSchema);',
                "",
                "export default User;",
            ].join("\n"),
        );

        const engine = await createForgeEngine(
            projectRoot,
            [mernPlugin],
        );

        const result = await engine.run({
            intent: "rename",
            target: {
                type: "model",
                name: "User",
            },
            parameters: {
                newName: "Customer",
            },
        });

        expect(result.success).toBe(false);
        expect(result.edits).toHaveLength(0);
        expect(result.diagnostics.length).toBeGreaterThan(0);
    });
});
