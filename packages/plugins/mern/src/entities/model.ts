// path: packages\plugins\mern\src\entities\model.ts

import type { BaseEntity } from "../../../../core/src/graph/entities/base.js";

export interface MongooseModelEntity extends BaseEntity {
  type: "model";
}