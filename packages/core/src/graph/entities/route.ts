// path: packages/core/src/graph/entities/route.ts

import type { BaseEntity } from "./base.js";

export interface RouteEntity extends BaseEntity {
  type: "route";

  method: string;

  path: string;

  handler: string;
}