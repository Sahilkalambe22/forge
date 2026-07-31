// path: packages/core/src/parser/parser.ts

import { parseAst } from "./ast/index.js";
import { analyzeImports } from "./extractors/imports.js";
import { analyzeExports } from "./extractors/exports.js";
import { analyzeReact } from "../../../plugins/mern/src/parser/react/analyzer.js";
import { analyzeExpress } from "../../../plugins/mern/src/parser/express/analyzer.js";
import { analyzeMongoose } from "../../../plugins/mern/src/parser/mongoose/analyzer.js";

import type {
  Document,
  ParsedDocument,
} from "./types.js";

export function parseDocument(
  document: Document
): ParsedDocument | null {
  const ast = parseAst(document);

  if (!ast) {
    return null;
  }

  return {
    ...document,
    ast,
    imports: analyzeImports(ast),
    exports: analyzeExports(ast),
    express: analyzeExpress(ast),
    react: analyzeReact(ast),
    mongoose: analyzeMongoose(ast),
  };
}