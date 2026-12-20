// path: packages\core\src\planner\tests\planner.test.ts

import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { it } from "vitest";

import { buildRepository } from "../../repository/index.js";
import { Resolver } from "../../resolver/index.js";
import { RepositoryIntelligence } from "../../intelligence/index.js";
import { ExtensionRegistry } from "../../pluginManager/index.js";
import { Planner } from "../index.js";

import { mernParserCapabilities } from "../../../../plugins/mern/src/parser/index.js";
import { mernEntityBuilders } from "../../../../plugins/mern/src/entities/index.js";
import { mernProjectDetector } from "../../../../plugins/mern/src/project/index.js";

async function main(): Promise<void> {

    console.log("");
    console.log("======================================");
    console.log(" Forge Planner Test");
    console.log("======================================");
    console.log("");

    const fixtureRoot = path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        "../../../../..",
        "tests",
        "fixtures",
        "react-basic",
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

    const repository =
        await buildRepository(
            registry,
            fixtureRoot,
        );

    const resolver =
        new Resolver(repository.graph);

    const intelligence =
        new RepositoryIntelligence(
            repository.graph,
            resolver,
            repository.project,
        );

    const planner =
        new Planner(intelligence);

    const component =
        intelligence.entities.findByType("component")[0];

    assert(component);

    const operations =
        planner.plan({
            intent: "rename",
            target: {
                type: "component",
                name: component.name,
            },
            parameters: {
                newName: `${component.name}Test`,
            },
        });

    assert.equal(
        operations.length,
        1,
    );

    const entity =
        intelligence.entities.findOneByName(
            "component",
            component.name,
        );

    assert(entity);

    assert.deepEqual(
        operations[0],
        {
            kind: "rename",
            entityId: entity.id,
            data: {
                newName: `${component.name}Test`,
            },
        },
    );

    assert.throws(
        () =>
            planner.plan({
                intent: "rename",
                target: {
                    type: "component",
                    name: "DoesNotExist",
                },
                parameters: {
                    newName: "SomethingElse",
                },
            }),
        /Unable to find component "DoesNotExist"\./,
    );

    console.log("✓ Missing Entity Handling");

    console.log("✓ Repository Intelligence");
    console.log("✓ Rename Planning");
    console.log("✓ Rename Operation");

    console.log("");
    console.log("======================================");
    console.log(" Planner Test Passed");
    console.log("======================================");
}

it("plans repository changes", main);
