// path: packages/core/src/graph/entities/model.ts

import type { BaseEntity } from "./base.js";

export interface ModelEntity extends BaseEntity {
  type: "model";
}