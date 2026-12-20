// path: packages\core\src\analyzer\tests\analyzer.test.ts

import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { it } from "vitest";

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
import { mernProjectDetector } from "../../../../plugins/mern/src/project/index.js";
import { reactDeadCodeProvider } from "../../../../plugins/mern/src/analyzers/reactDeadCodeProvider.js";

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
        path.dirname(fileURLToPath(import.meta.url)),
        "../../../../..",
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

    registry.projectDetectors.register(
        mernProjectDetector,
    );

    registry.deadCodeProviders.register(
        reactDeadCodeProvider,
    );

    const repository =
        await buildRepository(
            registry,
            fixtureRoot,
        );

    console.log(
        "Entry Points:",
        repository.project.entryPoints,
    );

    const graph =
        repository.graph;

    console.log("✓ Repository Built");

    //
    // Intelligence
    //

    const resolver =
        new Resolver(graph);

    const intelligence =
        new RepositoryIntelligence(
            graph,
            resolver,
            repository.project,
        );

    console.log("✓ Repository Intelligence");

    //
    // Analyzer Runner
    //

    const runner =
        new AnalyzerRunner(
            [
                new DependencyCycleAnalyzer(),
                new UnusedFileAnalyzer(),
                new DeadCodeAnalyzer(),
            ],
            registry.symbolUsageProviders.getAll(),
            registry.deadCodeProviders.getAll(),
        );

    console.log("✓ Analyzer Runner");

    //
    // Execute
    //

    const result =
        await runner.run({
            intelligence,
        });

    //
    // Validation
    //

    if (fixtureName === "react-basic") {

        assert.equal(
            result.diagnostics.length,
            2,
        );

        assert(
            result.diagnostics.some(
                diagnostic =>
                    diagnostic.code === "unused-file" &&
                    diagnostic.file?.endsWith(
                        "Dashboard.tsx",
                    ),
            ),
        );

        const deadCodeDiagnostics =
            result.diagnostics.filter(
                diagnostic => diagnostic.code === "dead-code",
            );

        assert.equal(
            deadCodeDiagnostics.length,
            1,
            "Expected only the unexported unused component to be reported.",
        );

        assert.equal(
            deadCodeDiagnostics[0].message,
            'Entity "UnusedWidget" is never referenced.',
        );

        assert(
            !deadCodeDiagnostics.some(
                diagnostic => diagnostic.message.includes("Dashboard"),
            ),
            "An exported component must not be reported as dead code.",
        );

        assert(
            !result.diagnostics.some(
                diagnostic =>
                    diagnostic.code === "unused-file" &&
                    diagnostic.file?.endsWith(
                        "index.tsx",
                    ),
            ),
        );

    }

    if (fixtureName === "dependency-cycle") {

        assert.equal(
            result.diagnostics.length,
            1,
        );

        const diagnostic =
            result.diagnostics[0];

        assert.equal(
            diagnostic.code,
            "dependency-cycle",
        );

        assert.equal(
            diagnostic.severity,
            "warning",
        );

        assert(
            diagnostic.file?.endsWith(
                "A.ts",
            ),
        );

        assert(
            diagnostic.relatedFiles !== undefined,
        );

        assert.equal(
            diagnostic.relatedFiles?.length,
            4,
        );

    }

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
                `    ${path.relative(
                    fixtureRoot,
                    diagnostic.file,
                ).replaceAll(path.sep, "/")}`,
            );

        }

    }

    console.log("");
    console.log("======================================");
    console.log(" Analyzer Test Passed");
    console.log("======================================");
}

it("analyzes repository fixtures", main);
