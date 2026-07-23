// packages/core/src/references/reference.ts

import type { SourceLocation } from "@babel/types";

export type ReferenceKind =
  | "identifier"
  | "member";

export interface CodeReference {
  id: string;

  name: string;

  kind: ReferenceKind;

  location: SourceLocation | null;
}