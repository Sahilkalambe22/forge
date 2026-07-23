// path: packages/core/src/graph/relationships/types.ts

export type RelationshipType =
  | "imports"
  | "reexports"
  | "dynamicImport"
  | "renders"
  | "uses"
  | "calls"
  | "references"
  | "handles";