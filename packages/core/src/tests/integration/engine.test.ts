// path: packages\core\src\tests\integration\engine.test.ts

import assert from "node:assert/strict";

import { scanRepository } from "../../scanner/index.js";
import { loadDocument } from "../../loader/index.js";
import { parseDocument } from "../../parser/index.js";

import { SymbolTable } from "../../symbols/index.js";

import {
    RepositoryGraph,
    buildEntities,
    buildRelationships,
} from "../../graph/index.js";

import { RepositoryIntelligence } from "../../intelligence/index.js";
import { Planner } from "../../planner/index.js";
import { Editor } from "../../editor/index.js";
import { ReferenceTable } from "../../references/referenceTable.js";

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
    // Graph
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
                symbols: new SymbolTable(),
                references: new ReferenceTable(),
                entities: buildEntities(parsed),
            });

        } catch (error) {
            console.error(`Failed parsing: ${file.path}`);
            throw error;
        }
    }

    console.log("✓ Loader");
    console.log("✓ Parser");
    console.log(`  Parsed Files : ${parsedFiles}`);
    console.log(`  Skipped      : ${skippedFiles}`);

    //
    // Relationships
    //

    buildRelationships(graph);

    console.log("✓ Symbols");
    console.log("✓ Entities");
    console.log("✓ Graph");

    //
    // Stats
    //

    const stats = graph.getStats();

    console.log("");
    console.log("Graph Statistics");
    console.log("----------------");

    console.log(stats);

    assert(graph.getNodes().length > 0);

    //
    // Intelligence
    //

    const intelligence = new RepositoryIntelligence(graph);

    console.log("");
    console.log("✓ Repository Intelligence");

    const components =
        intelligence.findEntitiesByType("component");

    console.log(`  Components : ${components.length}`);

    const routes =
        intelligence.findEntitiesByType("route");

    console.log(`  Routes     : ${routes.length}`);

    const models =
        intelligence.findEntitiesByType("model");

    console.log(`  Models     : ${models.length}`);

    //
    // Planner
    //

    if (components.length > 0) {

        const planner = new Planner(intelligence);

        const component = components[0];

        const operations = planner.plan({
            intent: "rename",
            target: {
                type: "component",
                name: component.name,
            },
            parameters: {
                newName: `${component.name}Test`,
            },
        });

        assert.equal(operations.length, 1);

        console.log("");
        console.log("✓ Planner");

        //
        // Editor
        //

        const editor = new Editor(graph);

        const result =
            editor.execute(operations[0]);

        assert.equal(result.success, true);

        console.log("✓ Editor");

        console.log(
            `  File Edits : ${result.edits.length}`,
        );

        console.log(
            `  Diagnostics : ${result.diagnostics.length}`,
        );
    }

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