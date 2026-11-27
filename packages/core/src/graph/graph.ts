// path: packages/core/src/graph/graph.ts

import type {
  GraphNode,
  GraphStats,
} from "./types.js";

import { EntityIndex } from "./entityIndex.js";
import type { RepositoryEntity } from "./types.js";
import type { Relationship } from "./relationships/relationship.js";
import { removeExtension } from "../resolver/pathResolver.js";
import type { FileRelationship } from "./relationships/fileRelationship.js";


export class RepositoryGraph {
  // File index
  private readonly nodes = new Map<string, GraphNode>();

  // Semantic index
  private readonly entityIndex = new EntityIndex();

  // Relationship index
  private readonly relationships: Relationship[] = [];

  //  base path index
  private readonly basePathIndex =
    new Map<string, GraphNode>();

  // File relationship index
  private readonly fileRelationships: FileRelationship[] = [];

  // Entity to Node index
  private readonly entityNodeIndex = new Map<string, GraphNode>();

  constructor(
        public readonly root: string,
    ) {}

  addNode(node: GraphNode): void {
    this.nodes.set(node.document.file.path, node);

    this.basePathIndex.set(removeExtension(node.document.file.path), node,);

    for (const entity of node.entities) {
      this.entityIndex.add(entity);
      this.entityNodeIndex.set(entity.id, node);
    }
  }

  getNode(path: string): GraphNode | undefined {
    return this.nodes.get(path);
  }

  hasNode(path: string): boolean {
    return this.nodes.has(path);
  }

  removeNode(_path: string): boolean {
  throw new Error(
    "RepositoryGraph.removeNode is not implemented.",
  );
}

  getNodes(): readonly GraphNode[] {
  return [...this.nodes.values()];
}

  clear(): void {
    this.nodes.clear();
    this.basePathIndex.clear();
    this.entityIndex.clear();
    this.entityNodeIndex.clear();
    this.relationships.length = 0;
    this.fileRelationships.length = 0;
  }

  // --------------------------------------------------
  // Relationship API
  // --------------------------------------------------

  addRelationship(
    relationship: Relationship,
  ): void {
    this.relationships.push(relationship);
  }

  getRelationships(): readonly Relationship[] {
    return [...this.relationships];
  }

  findRelationshipsFrom(
    id: string,
  ): Relationship[] {
    return this.relationships.filter(
      relationship => relationship.from === id,
    );
  }

  findRelationshipsTo(
    id: string,
  ): Relationship[] {
    return this.relationships.filter(
      relationship => relationship.to === id,
    );
  }

  // --------------------------------------------------
  // Entity API
  // --------------------------------------------------

  getEntities(): readonly RepositoryEntity[] {
    return this.entityIndex.getAll();
  }

  findEntityById(
    id: string,
  ): RepositoryEntity | undefined {
    return this.entityIndex.findById(id);
  }

  findEntitiesByName(
    name: string,
  ): RepositoryEntity[] {
    return this.entityIndex.findByName(name);
  }

  findEntitiesByFile(
    file: string,
  ): RepositoryEntity[] {
    return this.entityIndex.findByFile(file);
  }

  findEntitiesByType(
    type: RepositoryEntity["type"],
  ): RepositoryEntity[] {
    return this.entityIndex.findByType(type);
  }

  findNodeByEntityId(
    id: string,
  ): GraphNode | undefined {
    return this.entityNodeIndex.get(id);
  }

  // --------------------------------------------------
  // File Relationship API
  // --------------------------------------------------

  addFileRelationship(
    relationship: FileRelationship,
  ): void {
    this.fileRelationships.push(relationship);
  }

  getFileRelationships(): readonly FileRelationship[] {
    return this.fileRelationships;
  }

  getOutgoingFileRelationships(
    filePath: string,
  ): readonly FileRelationship[] {
    return this.fileRelationships.filter(
      relationship => relationship.source === filePath,
    );
  }

  getIncomingFileRelationships(
    filePath: string,
  ): readonly FileRelationship[] {
    return this.fileRelationships.filter(
      relationship => relationship.target === filePath,
    );
  }

  getStats(): GraphStats {
    return {
      nodeCount: this.nodes.size,
      entityRelationshipCount: this.relationships.length,
      fileRelationshipCount: this.fileRelationships.length,
    };
  }

  findNodeByBasePath(
    basePath: string,
  ): GraphNode | undefined {
    return this.basePathIndex.get(
      removeExtension(basePath),
    );
  }

}
