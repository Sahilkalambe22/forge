// path: packages/core/src/symbols/test-symbolBuilder.ts

import { parseDocument } from "../parser/parser.js";
import { createDocument } from "../testing/index.js";
import { buildSymbols } from "./builder.js";

const source = `
export interface User {
    id: string;
}

export class UserService {}

export function getUser() {}

const local = 1;

export const VERSION = "1.0.0";
`;

const document = parseDocument(
    createDocument("symbols.ts", source),
    
);

if (!document) {
    console.error("Failed to parse document");
    process.exit(1);
}
const symbols = buildSymbols(document);

console.log(symbols.getSymbols());