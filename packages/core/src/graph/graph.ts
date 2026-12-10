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
  ) { }

  addNode(node: GraphNode): void {
    const filePath = node.document.file.path;

    // Remove stale indexes if this file already exists.
    this.removeNode(filePath);

    this.nodes.set(filePath, node);
    this.basePathIndex.set(removeExtension(filePath), node);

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

  removeNode(filePath: string): boolean {
    const node = this.nodes.get(filePath);

    if (!node) return false;

    this.nodes.delete(filePath);

    for (const entity of node.entities) {
      this.entityIndex.remove(entity.id);
      this.entityNodeIndex.delete(entity.id);
    }

    const basePath = removeExtension(filePath);

    // Another file may share this extensionless path.
    const replacement = [...this.nodes.values()].find(
      candidate =>
        removeExtension(candidate.document.file.path) === basePath,
    );

    if (replacement) {
      this.basePathIndex.set(basePath, replacement);
    } else {
      this.basePathIndex.delete(basePath);
    }

    const entityIds = new Set(
      node.entities.map(entity => entity.id),
    );

    // Remove relationships involving entities from this file.
    for (let i = this.relationships.length - 1; i >= 0; i--) {
      const relationship = this.relationships[i];

      if (
        entityIds.has(relationship.from) ||
        entityIds.has(relationship.to)
      ) {
        this.relationships.splice(i, 1);
      }
    }

    // Remove file relationships involving this file.
    for (let i = this.fileRelationships.length - 1; i >= 0; i--) {
      const relationship = this.fileRelationships[i];

      if (
        relationship.source === filePath ||
        relationship.target === filePath
      ) {
        this.fileRelationships.splice(i, 1);
      }
    }

    return true;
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
