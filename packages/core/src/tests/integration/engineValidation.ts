// path: packages/core/src/tests/integration/engineValidation.ts

import assert from "node:assert/strict";
import path from "node:path";

import { buildRepository } from "../../repository/index.js";
import { createEngine } from "../../engine/index.js";
import { mernParserCapabilities } from "../../../../plugins/mern/src/parser/index.js";
import { mernEntityBuilders } from "../../../../plugins/mern/src/entities/index.js";
import { ExtensionRegistry } from "../../pluginManager/index.js";

async function main(): Promise<void> {
    console.log("");
    console.log("======================================");
    console.log(" Forge Engine Integration Test");
    console.log("======================================");
    console.log("");

    //
    // Fixture Repository
    //

    const fixtureRoot = path.resolve(
        process.cwd(),
        "tests",
        "fixtures",
        "react-basic",
    );

    console.log(`Repository : ${fixtureRoot}`);
    console.log("");

    //
    // Build Repository
    //

    const registry = new ExtensionRegistry();

    for (const parser of mernParserCapabilities) {
        registry.parsers.register(parser);
    }

    for (const builder of mernEntityBuilders) {
        registry.entityBuilders.register(builder);
    }

    const repository = await buildRepository(
        registry,
        fixtureRoot,
    );

    const graph = repository.graph;


    const stats = graph.getStats();

    assert(stats.nodeCount > 0);
    assert(stats.fileRelationshipCount > 0);

    console.log("✓ Repository Built");
    console.log(`  Nodes                : ${stats.nodeCount}`);
    console.log(`  File Relationships   : ${stats.fileRelationshipCount}`);
    console.log(`  Entity Relationships : ${stats.entityRelationshipCount}`);
    console.log("");

    //
    // Engine
    //

    const engine = createEngine(repository);

    console.log("✓ Engine Created");

    //
    // Analyzer
    //

    const components = engine.getComponents();

    assert(
        components.length > 0,
        "Expected at least one React component.",
    );

    console.log(
        `✓ Components Discovered : ${components.length}`,
    );

    //
    // Rename
    //

    const component = components[0];

    console.log("");
    console.log(
        `Renaming "${component.name}" -> "${component.name}Test"`,
    );

    const result = await engine.run({
        intent: "rename",
        target: {
            type: "component",
            name: component.name,
        },
        parameters: {
            newName: `${component.name}Test`,
        },
    });


    //
    // Validation
    //

    assert.equal(result.success, true);

    assert(result.operations.length > 0);

    assert(result.edits.length > 0);

    assert.equal(result.diagnostics.length, 0);

    console.log("✓ Planner");
    console.log(
        `  Operations : ${result.operations.length}`,
    );

    console.log("✓ Editor");
    console.log(
        `  File Edits : ${result.edits.length}`,
    );

    console.log("✓ Workspace");
    console.log(
        `  Applied : ${result.workspace.applied}`,
    );

    console.log("");
    console.log("======================================");
    console.log(" Forge Integration Test Passed");
    console.log("======================================");
}

main().catch(error => {
    console.error("");
    console.error("Forge Integration Test Failed");
    console.error(error);
    process.exit(1);
});