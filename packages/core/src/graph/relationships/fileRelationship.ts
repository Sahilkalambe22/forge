// path: packages/core/src/graph/relationships/fileRelationship.ts

export type FileRelationshipType = "imports";

export interface FileRelationship {
  id: string;
  type: FileRelationshipType;

  source: string; // normalized file path
  target: string; // normalized file path
}