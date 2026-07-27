// path: packages/core/src/tests/integration/engine.test.ts

import assert from "node:assert/strict";

import { scanRepository } from "../../scanner/index.js";
import { loadDocument } from "../../loader/index.js";
import { parseDocument } from "../../parser/index.js";

import {
    RepositoryGraph,
    buildEntities,
    buildRelationships,
} from "../../graph/index.js";

import { buildSymbols } from "../../symbols/index.js";
import { buildReferences } from "../../references/index.js";

import { RepositoryIntelligence } from "../../intelligence/index.js";
import { Planner } from "../../planner/index.js";
import { Editor } from "../../editor/index.js";

async function main(): Promise<void> {
    console.log("");
    console.log("======================================");
    console.log(" Forge Engine Validation");
    console.log("======================================");
    console.log("");

    //
    // Repository
    //

    const repository = await scanRepository();

    assert(repository.index.sourceFiles.length > 0);

    console.log("✓ Repository");
    console.log(`  Files Indexed : ${repository.index.sourceFiles.length}`);

    //
    // Graph Construction
    //

    const graph = new RepositoryGraph();

    let parsedFiles = 0;
    let skippedFiles = 0;

    for (const file of repository.index.sourceFiles) {
        try {
            const document = await loadDocument(file);

            const parsed = parseDocument(document);

            if (!parsed) {
                skippedFiles++;
                continue;
            }

            parsedFiles++;

            graph.addNode({
                document: parsed,
                symbols: buildSymbols(parsed),
                references: buildReferences(parsed),
                entities: buildEntities(parsed),
            });
        } catch (error) {
            console.error(`Failed parsing: ${file.path}`);
            throw error;
        }
    }

    console.log("✓ Loader");
    console.log("✓ Parser");
    console.log("✓ Symbols");
    console.log("✓ References");
    console.log("✓ Entities");
    console.log(`  Parsed Files : ${parsedFiles}`);
    console.log(`  Skipped      : ${skippedFiles}`);

    //
    // Graph
    //

    buildRelationships(graph);

    const stats = graph.getStats();

    assert.equal(
        stats.nodeCount,
        parsedFiles,
        "Every parsed file should produce one graph node.",
    );

    assert(
        stats.fileRelationshipCount > 0,
        "Expected at least one file relationship.",
    );
    assert(
        stats.entityRelationshipCount > 0,
        "Expected at least one component relationship.",
    );

    console.log("✓ Graph");

    //
    // Repository Intelligence
    //

    const intelligence = new RepositoryIntelligence(graph);

    const components = intelligence.findEntitiesByType("component");
    const routes = intelligence.findEntitiesByType("route");
    const models = intelligence.findEntitiesByType("model");

    assert(
        components.length > 0,
        "Expected at least one component.",
    );

    const component = intelligence.findEntitiesByName(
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

    assert.equal(operations.length, 1);

    plannerValidated = true;
    plannerOperationCount = operations.length;

    console.log("✓ Planner");

    const editor = new Editor(graph);

    const result = editor.execute(operations[0]);

    assert.equal(result.success, true);

    editorValidated = true;
    editorEditCount = result.edits.length;
    editorDiagnosticCount = result.diagnostics.length;

    console.log("✓ Editor");
    console.log(`  File Edits  : ${editorEditCount}`);
    console.log(`  Diagnostics : ${editorDiagnosticCount}`);

    console.log("");
    console.log("Component Relationships");
    console.log("-----------------------");

    for (const relationship of graph.getRelationships()) {
        const from = graph.findEntityById(relationship.from);
        const to = graph.findEntityById(relationship.to);

        console.log(
            `${from?.name} --${relationship.type}--> ${to?.name}`,
        );
    }

    //
    // Summary
    //

    console.log("");
    console.log("Repository Summary");
    console.log("------------------");

    console.log("");
    console.log("Files");
    console.log("-----");
    console.log(`Indexed : ${repository.index.sourceFiles.length}`);
    console.log(`Parsed  : ${parsedFiles}`);
    console.log(`Skipped : ${skippedFiles}`);

    console.log("");
    console.log("Entities");
    console.log("--------");
    console.log(`Components : ${components.length}`);
    console.log(`Routes     : ${routes.length}`);
    console.log(`Models     : ${models.length}`);

    console.log("");
    console.log("Graph");
    console.log("-----");
    console.log(`Nodes                : ${stats.nodeCount}`);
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
    console.log(`Edits       : ${editorEditCount}`);
    console.log(`Diagnostics : ${editorDiagnosticCount}`);

    console.log("");
    console.log("Pipeline");
    console.log("--------");
    console.log("Repository              PASS");
    console.log("Loader                  PASS");
    console.log("Parser                  PASS");
    console.log("Symbols                 PASS");
    console.log("References              PASS");
    console.log("Entities                PASS");
    console.log("Graph                   PASS");
    console.log("Repository Intelligence PASS");
    console.log(
        `Planner                ${plannerValidated ? "PASS" : "SKIPPED"}`,
    );
    console.log(
        `Editor                 ${editorValidated ? "PASS" : "SKIPPED"}`,
    );

    console.log("");
    console.log("======================================");
    console.log(" Forge Validation Passed");
    console.log("======================================");
}

main().catch((error) => {
    console.error("");
    console.error("Forge validation failed");
    console.error(error);
    process.exit(1);
});

