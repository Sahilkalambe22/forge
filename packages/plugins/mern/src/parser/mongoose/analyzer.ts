// path: packages/core/src/parser/extractors/mongoose/analyzer.ts

import * as t from "@babel/types";

import type {
  MongooseMetadata,
} from "../../../../../core/src/parser/types.js";

import { visitModels } from "./visitor.js";

export function analyzeMongoose(
  ast: t.File,
): MongooseMetadata {

  return {
    models: visitModels(ast),
  };
}