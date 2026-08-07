// path: packages/core/src/graph/relationships/fileRelationship.ts

export type FileRelationshipType = string;

export interface FileRelationship {
  id: string;
  type: FileRelationshipType;

  source: string;
  target: string; 
}