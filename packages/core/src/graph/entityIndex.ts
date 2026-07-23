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

    const byName = this.byName.get(entity.name) ?? [];
    byName.push(entity);
    this.byName.set(entity.name, byName);

    const byFile = this.byFile.get(entity.file) ?? [];
    byFile.push(entity);
    this.byFile.set(entity.file, byFile);

    const byType = this.byType.get(entity.type) ?? [];
    byType.push(entity);
    this.byType.set(entity.type, byType);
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
}