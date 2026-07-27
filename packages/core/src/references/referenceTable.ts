// packages/core/src/references/referenceTable.ts

import type { CodeReference } from "./reference.js";

export class ReferenceTable {
  private readonly references = new Map<string, CodeReference>();

  add(reference: CodeReference): void {
    this.references.set(reference.id, reference);
  }

  clear(): void {
    this.references.clear();
  }

  getReferences(): CodeReference[] {
    return [...this.references.values()];
  }

  findById(id: string): CodeReference | undefined {
    return this.references.get(id);
  }
  findByName(name: string): CodeReference[] {
    return this.getReferences().filter(
        reference => reference.name === name,
    );
}
}
