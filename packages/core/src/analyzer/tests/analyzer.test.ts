// path: packages\core\src\analyzer\tests\analyzer.test.ts

import assert from "node:assert/strict";
import path from "node:path";

import { buildRepository } from "../../repository/index.js";
import { Resolver } from "../../resolver/index.js";
import { RepositoryIntelligence } from "../../intelligence/index.js";

import {
    AnalyzerRunner,
    DependencyCycleAnalyzer,
    UnusedFileAnalyzer,
    DeadCodeAnalyzer,
} from "../index.js";

import { ExtensionRegistry } from "../../pluginManager/index.js";

import { mernParserCapabilities } from "../../../../plugins/mern/src/parser/index.js";
import { mernEntityBuilders } from "../../../../plugins/mern/src/entities/index.js";

async function main(): Promise<void> {

    console.log("");
    console.log("======================================");
    console.log(" Forge Analyzer Test");
    console.log("======================================");
    console.log("");

    //
    // Fixture Repository
    //

    const fixtureName =
        process.argv[2] ??
        "react-basic";

    const fixtureRoot = path.resolve(
        process.cwd(),
        "tests",
        "fixtures",
        fixtureName,
    );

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

    console.log("✓ Repository Built");

    //
    // Intelligence
    //

    const resolver = new Resolver(graph);

    const intelligence =
        new RepositoryIntelligence(
            graph,
            resolver,
        );

    console.log("✓ Repository Intelligence");

    //
    // Analyzer Runner
    //

    const runner =
        new AnalyzerRunner([
            new DependencyCycleAnalyzer(),
            new UnusedFileAnalyzer(),
            new DeadCodeAnalyzer(),
        ]);

    console.log("✓ Analyzer Runner");

    //
    // Execute
    //

    const result =
        await runner.run({
            intelligence,
        });

    assert(result);

    console.log("✓ Analyzer Executed");
    console.log("✓ Diagnostics");

    for (const diagnostic of result.diagnostics) {

        console.log(
            `  [${diagnostic.severity}] ${diagnostic.code}`,
        );

        console.log(
            `    ${diagnostic.message}`,
        );

        if (diagnostic.file) {

            console.log(
                `    ${intelligence.toRepositoryPath(
                    diagnostic.file,
                )}`,
            );

        }

    }

    console.log("");
    console.log("======================================");
    console.log(" Analyzer Test Passed");
    console.log("======================================");
}

main().catch(error => {

    console.error("");
    console.error("Analyzer Test Failed");
    console.error(error);

    process.exit(1);

});