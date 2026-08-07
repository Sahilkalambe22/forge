// path: packages/core/src/graph/relationships/relationship.ts

import type { RelationshipType } from "./types.js";

export interface Relationship {
  id: string;

  type: RelationshipType;

  from: string;

  to: string;

  metadata?: Readonly<Record<string, unknown>>;
}