// packages/core/src/references/test-references.ts

import assert from "node:assert/strict";

import { parseDocument } from "../parser/index.js";
import { extractReferences } from "./extractor.js";

const document = parseDocument({
    file: {
        path: "App.tsx",
        relativePath: "App.tsx",
        extension: ".tsx",
        size: 0,
    },
    content: `
import Button from "./Button";

function App() {
    const count = 0;

    return <Button />;
}

render(Button);

const obj = {
    name: count,
};

user.name;
`,
    language: "tsx",
});

assert(document, "Failed to parse document.");

const references = extractReferences(document);

const names = references.map((reference) => reference.name);

console.log(names);

assert(names.includes("Button"));
assert(names.includes("render"));
assert(names.includes("user"));
assert(names.includes("count"));

assert(!names.includes("div"));
assert(!names.includes("span"));
assert(!names.includes("name"));

console.log("✓ Reference extraction test passed");