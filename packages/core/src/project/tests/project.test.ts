// path: packages\core\src\project\tests\project.test.ts

import assert from "node:assert/strict";
import { it } from "vitest";

import { buildProject } from "../builder.js";

import type { RepositoryInfo } from "../../shared/index.js";

import type { ProjectDetector } from "../detector.js";
import { RepositoryGraph } from "../../graph/index.js";

it("builds a project from repository metadata", () => {
const detector: ProjectDetector = {

    id: "test",

    detect() {

        return {

            entryPoints: [
                "src/main.tsx",
            ],

            configurationFiles: [
                "tsconfig.json",
            ],

            metadata: {
                framework: "test",
            },

        };

    },

};



const repository: RepositoryInfo = {
    root: "/repo",
    name: "test-project",
    packageManager: "npm",
    nodeVersion: "20",

    dependencies: {},

    devDependencies: {},
};

const graph =
    new RepositoryGraph(
        repository.root,
    );

const project = buildProject(
    repository,
    graph,
    [detector],
);

assert.equal(project.root, repository.root);
assert.equal(project.name, repository.name);
assert.equal(project.packageManager, repository.packageManager);
assert.equal(project.nodeVersion, repository.nodeVersion);

assert.deepEqual(
    project.entryPoints,
    ["src/main.tsx"],
);

assert.deepEqual(
    project.configurationFiles,
    ["tsconfig.json"],
);

assert.deepEqual(
    project.getMetadata("framework"),
    "test",
);

console.log("✓ Project Builder");
console.log("✓ Project Detection");
});


