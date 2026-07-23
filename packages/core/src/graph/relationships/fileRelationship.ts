// path: packages/core/src/graph/fileRelationship.ts

export type FileRelationshipType = "imports";

export interface FileRelationship {
  id: string;
  type: FileRelationshipType;

  source: string; // normalized file path
  target: string; // normalized file path
}