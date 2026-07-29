// path: packages/core/src/editor/test-editor.ts

import assert from "node:assert/strict";

import {
    createComponentEntity,
    createGraphNode,
    createRepositoryGraph,
    createResolver,
} from "../testing/fixtures.js";
import { Editor } from "./editor.js";

import type { RenameOperation } from "../operations/index.js";
import { componentEntityId } from "../graph/utils.js";

const graph = createRepositoryGraph([
    createGraphNode("src/App.tsx", {
        content: `
function App() {
    return <App />;
}

export default App;
`,
        entities: [
            createComponentEntity(),
        ],
    }),
]);

const resolver = createResolver(graph);

const editor = new Editor(resolver);

const operation: RenameOperation = {
    kind: "rename",

    entityType: "component",

    entityId: componentEntityId(
        "src/App.tsx",
        "App",
    ),

    data: {
        newName: "Dashboard",
    },
};

const result = editor.execute(operation);

assert.equal(result.success, true);
assert.equal(result.edits.length, 1);
assert.equal(result.diagnostics.length, 0);

const edit = result.edits[0];

assert.equal(edit.path, "src/App.tsx");

assert.notEqual(
    edit.original,
    edit.updated,
);

assert.ok(
    edit.updated.includes("Dashboard"),
);

console.log("✓ Editor tests passed");