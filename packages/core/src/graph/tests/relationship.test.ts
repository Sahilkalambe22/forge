// path: packages\core\src\graph\tests\relationship.test.ts

import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { it } from "vitest";

import { buildRepository } from "../../repository/index.js";
import { Resolver } from "../../resolver/index.js";
import { RepositoryIntelligence } from "../../intelligence/index.js";

import { ExtensionRegistry } from "../../pluginManager/index.js";

import { mernParserCapabilities } from "../../../../plugins/mern/src/parser/index.js";
import { mernEntityBuilders } from "../../../../plugins/mern/src/entities/index.js";

async function main(): Promise<void> {

    console.log("");
    console.log("======================================");
    console.log(" Forge Relationship Test");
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

    const repository = await buildRepository(
        registry,
        fixtureRoot,
    );

    const graph = repository.graph;

    console.log("✓ Repository Built");

    const resolver =
        new Resolver(graph);

    const intelligence =
        new RepositoryIntelligence(
            graph,
            resolver,
            repository.project,
        );

    //
    // Validation
    //

    assert(
        graph.getFileRelationships().length > 0,
        "Expected file relationships.",
    );

    assert(
        graph.getRelationships().length > 0,
        "Expected entity relationships.",
    );

    assert(
        graph.getFileRelationships().some(
            relationship =>
                intelligence.toRepositoryPath(relationship.source) ===
                    "src/index.tsx" &&
                relationship.type === "imports" &&
                intelligence.toRepositoryPath(relationship.target) ===
                    "src/App.tsx",
        ),
        "Expected src/index.tsx to import src/App.tsx.",
    );

    //
    // File Relationships
    //

    console.log("");
    console.log("--------------------------------------");
    console.log(" File Relationships");
    console.log("--------------------------------------");
    console.log("");

    for (const relationship of graph.getFileRelationships()) {

        console.log(
            `${intelligence.toRepositoryPath(
                relationship.source,
            )}`,
        );

        console.log(
            `  ${relationship.type}`,
        );

        console.log(
            `    ${intelligence.toRepositoryPath(
                relationship.target,
            )}`,
        );

        console.log("");

    }

    //
    // Entity Relationships
    //

    console.log("--------------------------------------");
    console.log(" Entity Relationships");
    console.log("--------------------------------------");
    console.log("");

    const grouped = new Map<
        string,
        {
            name: string;
            relationships: {
                type: string;
                target: string;
            }[];
        }
    >();

    for (const relationship of graph.getRelationships()) {

        const from =
            graph.findEntityById(
                relationship.from,
            );

        const to =
            graph.findEntityById(
                relationship.to,
            );

        if (!from || !to) {
            continue;
        }

        let group =
            grouped.get(from.id);

        if (!group) {

            group = {
                name: from.name,
                relationships: [],
            };

            grouped.set(
                from.id,
                group,
            );

        }

        group.relationships.push({
            type: relationship.type,
            target: to.name,
        });

    }

    for (const group of grouped.values()) {

        console.log(group.name);

        for (const relationship of group.relationships) {

            console.log(
                `  ${relationship.type}`,
            );

            console.log(
                `    ${relationship.target}`,
            );

        }

        console.log("");

    }

    console.log("======================================");
    console.log(" Relationship Test Passed");
    console.log("======================================");

}

it("builds repository relationships", main);
