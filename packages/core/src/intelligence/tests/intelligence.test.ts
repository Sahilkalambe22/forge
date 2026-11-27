// path: packages\core\src\intelligence\tests\intelligence.test.ts

import assert from "node:assert/strict";
import { it } from "vitest";

import {
    createComponentEntity,
    createGraphNode,
    createRepositoryGraph,
    createRepositoryIntelligence,
} from "../../testing/fixtures.js";

it("answers repository intelligence queries", () => {
const app =
    createGraphNode(
        "src/App.tsx",
        {
            content: `
                import Home from "./Home";

                export default function App() {
                    return <Home />;
                }
            `,
            language: "typescript",
            entities: [
                createComponentEntity({
                    file: "src/App.tsx",
                    name: "App",
                }),
            ],
        },
    );

const home =
    createGraphNode(
        "src/Home.tsx",
        {
            content: `
                export default function Home() {
                    return <div>Hello</div>;
                }
            `,
            language: "typescript",
            entities: [
                createComponentEntity({
                    file: "src/Home.tsx",
                    name: "Home",
                }),
            ],
        },
    );

const utils =
    createGraphNode(
        "src/utils.ts",
        {
            content: `
                export function format(value: string) {
                    return value.trim();
                }
            `,
            language: "typescript",
        },
    );

const graph =
    createRepositoryGraph([
        app,
        home,
        utils,
    ]);

graph.addRelationship({
    id: "app-home",
    type: "depends-on",
    from: "test-component:src/App.tsx#App",
    to: "test-component:src/Home.tsx#Home",
});

graph.addFileRelationship({
    id: "file-app-home",
    type: "import",
    source: "src/App.tsx",
    target: "src/Home.tsx",
});

const intelligence =
    createRepositoryIntelligence(graph);

//
// Entity Queries
//

const entities =
    intelligence.entities.getAll();

assert.equal(
    entities.length,
    2,
);

assert.equal(
    intelligence.entities.findByName("App").length,
    1,
);

assert.equal(
    intelligence.entities.findByType("component").length,
    2,
);

assert.equal(
    intelligence.entities.findByFile("src/App.tsx").length,
    1,
);

assert.equal(
    intelligence.entities.findOneByName(
        "component",
        "App",
    )?.name,
    "App",
);

assert.equal(
    intelligence.entities.findById(
        entities[0].id,
    )?.id,
    entities[0].id,
);

assert.equal(
    intelligence.entities.findNode(
        entities[0].id,
    ),
    app,
);

//
// File Queries
//

assert.equal(
    intelligence.files.getAll().length,
    3,
);

assert.equal(
    intelligence.files.findByPath("src/App.tsx"),
    app,
);

assert.equal(
    intelligence.files.findByPath("missing.ts"),
    undefined,
);

assert.deepEqual(
    intelligence.files
        .findImportedEntities("src/App.tsx")
        .map(entity => entity.name),
    ["Home"],
);

//
// Dependency Queries
//

assert.deepEqual(
    intelligence.dependencies
        .findFileDependencies("src/App.tsx")
        .map(node => node.document.file.path),
    ["src/Home.tsx"],
);

assert.deepEqual(
    intelligence.dependencies
        .findFileDependents("src/Home.tsx")
        .map(node => node.document.file.path),
    ["src/App.tsx"],
);

//
// Document Queries
//

const document =
    intelligence.documents.findByPath(
        "src/App.tsx",
    );

assert(document);

assert.equal(
    intelligence.documents.getLanguage(
        "src/App.tsx",
    ),
    "typescript",
);

assert(
    intelligence.documents.getAST(
        "src/App.tsx",
    ),
);

assert.equal(
    intelligence.documents.getAll().length,
    3,
);

assert.equal(
    intelligence.documents.findByLanguage(
        "typescript",
    ).length,
    3,
);

assert.equal(
    intelligence.documents.getImports(
        "src/App.tsx",
    ).length,
    1,
);

assert.equal(
    intelligence.documents.getExports(
        "src/Home.tsx",
    ).length,
    1,
);

assert.equal(
    intelligence.documents.findContainingImport(
        "./Home",
    ).length,
    1,
);


assert.equal(
    intelligence.documents.findContainingExport(
        "default",
    ).length,
    2,
);

//
// Symbol Queries
//

const symbols =
    intelligence.symbols.getAll();

assert(
    symbols.length > 0,
);

assert(
    intelligence.symbols.findByName(
        "App",
    ).length > 0,
);

assert(
    intelligence.symbols.findByName(
        "Home",
    ).length > 0,
);

assert(
    intelligence.symbols.findByKind(
        "function",
    ).length > 0,
);

assert(
    intelligence.symbols.findExported().length > 0,
);

assert(
    intelligence.symbols.findDefaultExport().length > 0,
);

assert(
    intelligence.symbols.findByFile(
        "src/App.tsx",
    ).length > 0,
);

//
// Reference Queries
//

const references =
    intelligence.references.getAll();

assert(
    references.length > 0,
    "Expected references to be discovered.",
);

assert(
    intelligence.references.findByName(
        "Home",
    ).length > 0,
    "Expected Home references.",
);

assert(
    intelligence.references.findByFile(
        "src/App.tsx",
    ).length > 0,
    "Expected references in App.tsx.",
);

assert(
    intelligence.references.findResolved().length > 0,
    "Expected at least one resolved reference.",
);

//
// Entity Reference Queries
//

const homeEntity =
    intelligence.entities.findOneByName(
        "component",
        "Home",
    );

assert(homeEntity);

assert(
    intelligence.entities.findReferences(
        homeEntity.id,
    ).length > 0,
    "Expected Home entity references.",
);

//
// Entry Points
//
// createRepositoryIntelligence() uses a Project
// with no entry points, so verify the empty contract.
//

//
// Configured Entry Points and Unused Files
//

const entryPointIntelligence =
    createRepositoryIntelligence(
        graph,
        ["src/App.tsx"],
    );

assert.deepEqual(
    entryPointIntelligence.entryPoints.getAll(),
    ["src/App.tsx"],
);

assert.equal(
    entryPointIntelligence.entryPoints.has(
        "src/App.tsx",
    ),
    true,
);

assert.equal(
    entryPointIntelligence.entryPoints.has(
        "src/utils.ts",
    ),
    false,
);

assert.equal(
    entryPointIntelligence.files.isUnused(
        "src/App.tsx",
    ),
    false,
    "An entry point must not be reported as unused.",
);

assert.equal(
    entryPointIntelligence.files.isUnused(
        "src/utils.ts",
    ),
    true,
    "An unreferenced non-entry-point file should be unused.",
);

assert.equal(
    entryPointIntelligence.files.isUnused(
        "missing.ts",
    ),
    false,
    "A missing file must not be reported as unused.",
);

assert.deepEqual(
    intelligence.entryPoints.getAll(),
    [],
);

assert.equal(
    intelligence.entryPoints.has(
        "src/App.tsx",
    ),
    false,
);

console.log(
    "✓ Repository Intelligence tests passed",
);
});
