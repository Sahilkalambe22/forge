// path: packages\plugins\mern\src\project\test\detector.test.ts

import assert from "node:assert/strict";
import { it } from "vitest";

import { createGraphNode, createRepositoryGraph } from "../../../../../core/src/testing/index.js";

import type { RepositoryInfo } from "../../../../../core/src/shared/index.js";

import { mernProjectDetector } from "../detector.js";

it("detects React projects", () => {
const repository: RepositoryInfo = {
    root: "D:/repo",
    name: "react-app",
    packageManager: "npm",
    nodeVersion: "20",
    dependencies: {
        react: "^19.0.0",
    },
    devDependencies: {},
};

const graph = createRepositoryGraph([
    createGraphNode("src/index.tsx", {
        content: 'import App from "./App"; App();',
        language: "tsx",
    }),
]);

const result = mernProjectDetector.detect({
    repository,
    graph,
});

assert.deepEqual(result.entryPoints, ["src/index.tsx"]);
assert.deepEqual(result.metadata?.frameworks, ["react"]);

console.log("✓ MERN Project Detector");
});

it("detects nested package main entry points", () => {
    const repository: RepositoryInfo = {
        root: "D:/repo",
        name: "react-app",
        packageManager: "npm",
        nodeVersion: "20",
        dependencies: {
            react: "^19.0.0",
            express: "^5.0.0",
        },
        devDependencies: {},
        packageManifests: [
            {
                relativePath: "package.json",
            },
            {
                relativePath: "notevaultBackend/package.json",
                main: "index.js",
            },
        ],
    };

    const graph = createRepositoryGraph([
        createGraphNode("src/index.js", {
            content: "export default function App() {}",
        }),
        createGraphNode("notevaultBackend/index.js", {
            content: "const express = require('express');",
            language: "javascript",
        }),
    ]);

    const result = mernProjectDetector.detect({
        repository,
        graph,
    });

    assert.deepEqual(
        result.entryPoints,
        [
            "src/index.js",
            "notevaultBackend/index.js",
        ],
    );

    assert.deepEqual(
        result.metadata?.frameworks,
        ["react", "express"],
    );
});