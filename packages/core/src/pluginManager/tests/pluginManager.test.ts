// path: packages\core\src\pluginManager\tests\pluginManager.test.ts

import assert from "node:assert/strict";
import { it } from "vitest";

import type { ParserCapability } from "../../parser/capability.js";
import type { EntityBuilder } from "../../graph/entities/entityBuilder.js";
import type { RelationshipBuilder } from "../../graph/relationships/builders/index.js";
import type { ParsedDocument } from "../../parser/types.js";
import type { RepositoryEntity } from "../../graph/index.js";
import type { RenameHandler } from "../../editor/index.js";
import type {
    ExecutorExtension,
    PlannerExtension,
} from "../extensions/index.js";
import {
    ExtensionRegistry,
    PluginManager,
    type ForgePlugin,
} from "../index.js";

const fakeParser: ParserCapability = {

    id: "test.parser",

    name: "Test Parser",

    parse() {
        return {};
    },

};

const fakeEntityBuilder: EntityBuilder = {

    build(
        _document: ParsedDocument,
    ): RepositoryEntity[] {

        return [];

    },

};

const fakeRelationshipBuilder: RelationshipBuilder = {

    build() {
        //
    },

};

const fakeRenameHandler: RenameHandler = (
    _context,
    _operation,
) => ({
    success: true,
    edits: [],
    diagnostics: [],
});

const fakeExecutor: ExecutorExtension = {
    supports() {
        return false;
    },

    execute() {
        return {
            success: true,
            edits: [],
            diagnostics: [],
        };
    },
};

const fakePlanner: PlannerExtension = {
    supports() {
        return false;
    },

    plan() {
        return [];
    },
};

async function main(): Promise<void> {

    console.log("");
    console.log("======================================");
    console.log(" Plugin Manager Test");
    console.log("======================================");
    console.log("");

    const registry = new ExtensionRegistry();

    const manager = new PluginManager(
        registry,
    );

    let activated = false;
    let deactivated = false;

    const plugin: ForgePlugin = {

        id: "test.plugin",

        name: "Test Plugin",

        version: "1.0.0",

        activate(context) {

            activated = true;

            context.registerParser(
                fakeParser,
            );

            context.registerEntityBuilder(
                fakeEntityBuilder,
            );

            context.registerRelationshipBuilder(
                fakeRelationshipBuilder,
            );

            context.registerRenameHandler(
                "component",
                fakeRenameHandler,
            );

            context.registerExecutor(
                fakeExecutor,
            );

            context.registerPlanner(
                fakePlanner,
            );

        },

        deactivate() {

            deactivated = true;

        },

    };

    //
    // Register
    //

    manager.register(plugin);

    assert.equal(
        manager.registeredPlugins().length,
        1,
    );

    //
    // Duplicate Register
    //

    manager.register(plugin);

    assert.equal(
        manager.registeredPlugins().length,
        1,
    );

    //
    // Activate
    //

    await manager.activate();

    assert.equal(
        activated,
        true,
    );

    assert.equal(
        registry.parsers.getAll().length,
        1,
    );

    assert.equal(
        registry.entityBuilders.getAll().length,
        1,
    );

    assert.equal(
        registry.relationshipBuilders.getAll().length,
        1,
    );

    assert.equal(
        registry.renameHandlers.get("component"),
        fakeRenameHandler,
    );

    assert.deepEqual(
        registry.executors.getAll(),
        [fakeExecutor],
    );

    assert.deepEqual(
        registry.planners.getAll(),
        [fakePlanner],
    );

    //
    // Duplicate Activate
    //

    await manager.activate();

    assert.equal(
        registry.parsers.getAll().length,
        1,
    );

    assert.equal(
        registry.entityBuilders.getAll().length,
        1,
    );

    assert.equal(
        registry.relationshipBuilders.getAll().length,
        1,
    );

    assert.deepEqual(
        registry.executors.getAll(),
        [fakeExecutor],
    );

    assert.deepEqual(
        registry.planners.getAll(),
        [fakePlanner],
    );

    //
    // Deactivate
    //

    await manager.deactivate();

    assert.equal(
        deactivated,
        true,
    );

    assert.equal(
        registry.parsers.getAll().length,
        0,
    );

    assert.equal(
        registry.entityBuilders.getAll().length,
        0,
    );

    assert.equal(
        registry.relationshipBuilders.getAll().length,
        0,
    );

    assert.equal(
        registry.renameHandlers.get("component"),
        undefined,
    );

    assert.equal(
        registry.executors.getAll().length,
        0,
    );

    assert.equal(
        registry.planners.getAll().length,
        0,
    );

    console.log("✓ Register");
    console.log("✓ Duplicate Register");
    console.log("✓ Activate");
    console.log("✓ Duplicate Activate");
    console.log("✓ Deactivate");
    console.log("");

    console.log("======================================");
    console.log(" Plugin Manager Test Passed");
    console.log("======================================");

}

it("manages plugin lifecycles", main);
