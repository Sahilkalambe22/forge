// path: packages\plugins\mern\src\entities\route.ts

import type { BaseEntity } from "../../../../core/src/graph/entities/base.js";

export interface ExpressRouteEntity extends BaseEntity {
  type: "route";

  method: string;

  path: string;

  handler: string;
}