// path: packages/core/src/graph/entities/base.ts

export type EntityType =
  | "component"
  | "route"
  | "model";

export interface BaseEntity {
  id: string;
  type: EntityType;
  name: string;
  file: string;
}