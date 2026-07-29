// path: packages\core\src\tests\integration\engineValidation.ts

import assert from "node:assert/strict";

import { scanRepository } from "../../scanner/index.js";
import { buildRepository } from "../../repository/index.js";

import { RepositoryIntelligence } from "../../intelligence/index.js";
import { Planner } from "../../planner/index.js";
import { Editor } from "../../editor/index.js";
import { Resolver } from "../../resolver/index.js";
import { createEngine } from "../../engine/index.js";

async function main(): Promise<void> {
    console.log("");
    console.log("======================================");
    console.log(" Forge Engine Validation");
    console.log("======================================");
    console.log("");

    //
    // Repository Scan
    //

    const repository = await scanRepository();

    assert(repository.index.sourceFiles.length > 0);

    console.log("✓ Repository Scan");
    console.log(
        `  Files Indexed : ${repository.index.sourceFiles.length}`,
    );

    //
    // Repository Builder
    //

    const graph = await buildRepository(
        repository.repository.root,
    );

    const stats = graph.getStats();

    assert(
        stats.nodeCount > 0,
        "Expected repository graph to contain nodes.",
    );

    assert(
        stats.fileRelationshipCount > 0,
        "Expected at least one file relationship.",
    );

    assert(
        stats.entityRelationshipCount > 0,
        "Expected at least one entity relationship.",
    );

    console.log("✓ Repository Builder");
    console.log("✓ Graph");

    //
    // Repository Intelligence
    //

    const resolver = new Resolver(graph);

    const intelligence = new RepositoryIntelligence(graph, resolver);

    const components =
        intelligence.findEntitiesByType("component");

    const routes =
        intelligence.findEntitiesByType("route");

    const models =
        intelligence.findEntitiesByType("model");

    assert(
        components.length > 0,
        "Expected at least one component.",
    );

    const component =
        intelligence.findEntitiesByName(
            components[0].name,
        );

    assert(
        component,
        "RepositoryIntelligence failed to resolve component by name.",
    );

    console.log("✓ Repository Intelligence");

    //
    // Planner / Editor
    //

    let plannerValidated = false;
    let editorValidated = false;

    let plannerOperationCount = 0;
    let editorEditCount = 0;
    let editorDiagnosticCount = 0;

    const planner = new Planner(intelligence);

    const operations = planner.plan({
        intent: "rename",
        target: {
            type: "component",
            name: components[0].name,
        },
        parameters: {
            newName: `${components[0].name}Test`,
        },
    });

    assert.equal(
        operations.length,
        1,
    );

    plannerValidated = true;
    plannerOperationCount = operations.length;

    console.log("✓ Planner");

    const editor = new Editor(resolver);

    const result =
        editor.execute(operations[0]);

    assert.equal(
        result.success,
        true,
    );

    editorValidated = true;
    editorEditCount = result.edits.length;
    editorDiagnosticCount =
        result.diagnostics.length;

    console.log("✓ Editor");
    console.log(
        `  File Edits  : ${editorEditCount}`,
    );
    console.log(
        `  Diagnostics : ${editorDiagnosticCount}`,
    );

    console.log("");
    console.log("Component Relationships");
    console.log("-----------------------");

    for (const relationship of graph.getRelationships()) {
        const from =
            graph.findEntityById(
                relationship.from,
            );

        const to =
            graph.findEntityById(
                relationship.to,
            );

        console.log(
            `${from?.name} --${relationship.type}--> ${to?.name}`,
        );
    }

    //
    // Engine
    //

    const engine =
        createEngine(graph);

    const engineResult =
        await engine.run({
            intent: "rename",
            target: {
                type: "component",
                name: components[0].name,
            },
            parameters: {
                newName: `${components[0].name}EngineTest`,
            },
        });

    assert.equal(
        engineResult.success,
        true,
    );

    console.log("✓ Engine");

    //
    // Summary
    //

    console.log("");
    console.log("Repository Summary");
    console.log("------------------");

    console.log("");
    console.log("Files");
    console.log("-----");
    console.log(
        `Indexed : ${repository.index.sourceFiles.length}`,
    );

    console.log("");
    console.log("Entities");
    console.log("--------");
    console.log(
        `Components : ${components.length}`,
    );
    console.log(
        `Routes     : ${routes.length}`,
    );
    console.log(
        `Models     : ${models.length}`,
    );

    console.log("");
    console.log("Graph");
    console.log("-----");
    console.log(
        `Nodes                : ${stats.nodeCount}`,
    );
    console.log(
        `File Relationships   : ${stats.fileRelationshipCount}`,
    );
    console.log(
        `Entity Relationships : ${stats.entityRelationshipCount}`,
    );

    console.log("");
    console.log("Planner");
    console.log("-------");
    console.log(
        `Operations Generated : ${plannerOperationCount}`,
    );

    console.log("");
    console.log("Editor");
    console.log("------");
    console.log(
        `Edits       : ${editorEditCount}`,
    );
    console.log(
        `Diagnostics : ${editorDiagnosticCount}`,
    );

    console.log("");
    console.log("Pipeline");
    console.log("--------");
    console.log("Repository Scan         PASS");
    console.log("Repository Builder      PASS");
    console.log("Graph                   PASS");
    console.log("Repository Intelligence PASS");
    console.log(
        `Planner                ${plannerValidated
            ? "PASS"
            : "SKIPPED"
        }`,
    );
    console.log(
        `Editor                 ${editorValidated
            ? "PASS"
            : "SKIPPED"
        }`,
    );

    console.log("");
    console.log("======================================");
    console.log(" Forge Validation Passed");
    console.log("======================================");
}

main().catch((error) => {
    console.error("");
    console.error(
        "Forge validation failed",
    );
    console.error(error);
    process.exit(1);
});