// path: packages/core/src/graph/entityIndex.ts

import type { RepositoryEntity } from "./types.js";

export class EntityIndex {
  private readonly byId = new Map<string, RepositoryEntity>();

  private readonly byName = new Map<string, RepositoryEntity[]>();

  private readonly byFile = new Map<string, RepositoryEntity[]>();

  private readonly byType = new Map<
    RepositoryEntity["type"],
    RepositoryEntity[]
  >();

  add(entity: RepositoryEntity): void {
    this.byId.set(entity.id, entity);

    this.addToIndex(this.byName, entity.name, entity);
    this.addToIndex(this.byFile, entity.file, entity);
    this.addToIndex(this.byType, entity.type, entity);
  }

  clear(): void {
    this.byId.clear();
    this.byName.clear();
    this.byFile.clear();
    this.byType.clear();
  }

  getAll(): RepositoryEntity[] {
    return [...this.byId.values()];
  }

  findById(id: string): RepositoryEntity | undefined {
    return this.byId.get(id);
  }

  findByName(name: string): RepositoryEntity[] {
    return this.byName.get(name) ?? [];
  }

  findByFile(file: string): RepositoryEntity[] {
    return this.byFile.get(file) ?? [];
  }

  findByType(
    type: RepositoryEntity["type"],
  ): RepositoryEntity[] {
    return this.byType.get(type) ?? [];
  }

  private addToIndex<K>(
    index: Map<K, RepositoryEntity[]>,
    key: K,
    entity: RepositoryEntity,
  ): void {
    const entries = index.get(key);

    if (entries) {
      entries.push(entity);
      return;
    }

    index.set(key, [entity]);
  }
}