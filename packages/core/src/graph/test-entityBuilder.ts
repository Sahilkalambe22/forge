import { buildEntities } from "./entities/entityBuilder.js";

import { createDocument } from "../testing/fixtures.js";
import { parseDocument } from "../parser/parser.js";

const source = `
import express from "express";
import { model } from "mongoose";

export function Button() {}

export const Card = () => {};

const app = express();

app.get("/users", getUsers);

const User = model("User", schema);
`;

const document = createDocument(
  "src/example.tsx",
  source,
  "typescript",
);

const parsedDocument = parseDocument(document);

if (!parsedDocument) {
  console.error("Failed to parse document");
  process.exit(1);
}

const entities = buildEntities(parsedDocument);

console.log("Entities:");
console.log(JSON.stringify(entities, null, 2));

console.assert(
  entities.length === 4,
  `Expected 4 entities, got ${entities.length}`,
);

console.assert(
  entities.filter(e => e.type === "component").length === 2,
  "Expected 2 React components",
);

console.assert(
  entities.filter(e => e.type === "route").length === 1,
  "Expected 1 Express route",
);

console.assert(
  entities.filter(e => e.type === "model").length === 1,
  "Expected 1 Mongoose model",
);

console.log("✓ Entity Builder test passed");