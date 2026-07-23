// path: packages/core/src/graph/entities/component.ts

import type { BaseEntity } from "./base.js";

export interface ComponentEntity extends BaseEntity {
  type: "component";

  kind: "function" | "arrow" | "class";

  exported: boolean;

  defaultExport: boolean;
}