// path: packages/core/src/graph/test-graph.ts

import { scanRepository } from "../scanner/index.js";

import { parseDocument } from "../parser/parser.js";

import { buildEntities } from "./entities/index.js";
import { RepositoryGraph } from "./graph.js";
import { buildRelationships } from "./relationships/index.js";
import { loadDocument } from "../loader/index.js";
import { SymbolTable } from "../symbols/index.js";
import { ReferenceTable } from "../references/referenceTable.js";

async function main(): Promise<void> {
  const { index } = await scanRepository();
  const graph = new RepositoryGraph();

  

for (const file of index.sourceFiles) {
  try {
    console.log(`Parsing: ${file.path}`);

    const document = await loadDocument(file);

    const parsed = parseDocument(document);

    if (!parsed) {
        continue;
    }

    const entities = buildEntities(parsed);

    graph.addNode({
      document: parsed,
        symbols: new SymbolTable(),
        references : new ReferenceTable,
      entities,
    });
  } catch (error) {
    console.error("\nFailed file:");
    console.error(file.path);
    throw error;
  }
}
  buildRelationships(graph);

  printGraph(graph);
}

function printGraph(
  graph: RepositoryGraph,
): void {
  console.log("\n========== GRAPH ==========\n");

  printNodes(graph);

  printEntities(graph);

  printRelationships(graph);

  printStats(graph);
}

function printNodes(
  graph: RepositoryGraph,
): void {
  console.log("Nodes");
  console.log("-----");

  for (const node of graph.getNodes()) {
    console.log(node.document.file.path);
  }

  console.log();
}

function printEntities(
  graph: RepositoryGraph,
): void {
  console.log("Entities");
  console.log("--------");

  for (const entity of graph.getEntities()) {
console.log(
  `${entity.type.padEnd(12)} ${entity.name.padEnd(30)} ${entity.id}`,
);
  }

  console.log();
}

function printRelationships(
  graph: RepositoryGraph,
): void {

  if (graph.getRelationships().length === 0) {
    console.log("(none)");
    console.log();
    return;
  }

  for (const relationship of graph.getRelationships()) {
    const from =
      graph.findEntityById(relationship.from);

    const to =
      graph.findEntityById(relationship.to);

    console.log(
      `${from?.name ?? relationship.from} --${relationship.type}--> ${to?.name ?? relationship.to}`,
    );
  }

  console.log();
}

function printStats(
  graph: RepositoryGraph,
): void {
  console.log("Stats");
  console.log("-----");

  console.log(graph.getStats());

  console.log();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});