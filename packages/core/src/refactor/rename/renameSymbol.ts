// path: packages\core\src\refactor\rename\renameSymbol.ts

import type { NodePath } from "@babel/traverse";
import * as t from "@babel/types";

import type { FileEdit } from "../../editor/types.js";
import { generateCode, traverse } from "../../parser/ast/index.js";
import type { ParsedDocument } from "../../parser/types.js";
import { referenceId } from "../../references/index.js";
import type { ResolvedReference } from "../../resolver/index.js";
import type { CodeSymbol } from "../../symbols/index.js";

type ReferencePath =
  | NodePath<t.Identifier>
  | NodePath<t.JSXIdentifier>;

function matchesLocation(
  left: t.Node["loc"],
  right: t.Node["loc"],
): boolean {
  return !!left && !!right &&
    left.start.line === right.start.line &&
    left.start.column === right.start.column;
}

function getExportedName(
  node: t.ExportSpecifier,
): string {
  return t.isIdentifier(node.exported)
    ? node.exported.name
    : node.exported.value;
}

function findReferencePaths(
  document: ParsedDocument,
  references: readonly ResolvedReference[],
): {
  reference: ResolvedReference;
  path: ReferencePath;
}[] {
  const selected = new Map(
    references.map(reference => [
      reference.reference.id,
      reference,
    ]),
  );

  const matches: {
    reference: ResolvedReference;
    path: ReferencePath;
  }[] = [];

  const add = (path: ReferencePath) => {
    if (!path.node.loc) {
      return;
    }

    const reference = selected.get(referenceId(
      document.file.relativePath,
      path.node.name,
      path.node.loc,
    ));

    if (reference) {
      matches.push({ reference, path });
    }
  };

  traverse(document.ast, {
    Identifier(path) {
      add(path);
    },

    JSXIdentifier(path) {
      add(path);
    },
  });

  return matches;
}

function renameNamespaceMember(
  path: ReferencePath,
  oldName: string,
  newName: string,
): void {
  const parent = path.parent;

  if (
    t.isMemberExpression(parent) &&
    parent.object === path.node &&
    !parent.computed &&
    t.isIdentifier(parent.property) &&
    parent.property.name === oldName
  ) {
    parent.property.name = newName;
  }

  if (
    t.isJSXMemberExpression(parent) &&
    parent.object === path.node &&
    t.isJSXIdentifier(parent.property) &&
    parent.property.name === oldName
  ) {
    parent.property.name = newName;
  }
}

function renameReExportSpecifier(
  path: NodePath<t.ExportSpecifier>,
  oldName: string,
  newName: string,
): void {
  const localName = path.node.local.name;
  const binding = path.scope.getBinding(localName);

  if (binding && t.isImportSpecifier(binding.path.node)) {
    const imported = binding.path.node.imported;

    if (
      t.isIdentifier(imported) &&
      imported.name === oldName
    ) {
      imported.name = newName;
    }

    if (binding.path.node.local.name === oldName) {
      binding.path.node.local.name = newName;
    }
  }

  if (path.node.local.name === oldName) {
    path.node.local.name = newName;
  }

  if (
    path.node.local.name === newName &&
    getExportedName(path.node) === oldName
  ) {
    if (t.isIdentifier(path.node.exported)) {
      path.node.exported.name = newName;
    } else {
      path.node.exported.value = newName;
    }
  }
}

export function renameSymbol(
  document: ParsedDocument,
  symbol: CodeSymbol | null,
  references: readonly ResolvedReference[],
  newName: string,
  oldNameOverride?: string,
  exportedNames: readonly string[] = [],
): FileEdit {
  const oldName =
    symbol?.name ??
    oldNameOverride ??
    references[0]?.symbol?.name;

  if (!oldName) {
    return {
      path: document.file.path,
      original: document.content,
      updated: document.content,
    };
  }

  const referencesWithBindings = findReferencePaths(
    document,
    references,
  ).map(entry => ({
    ...entry,
    binding: entry.path.scope.getBinding(
      entry.reference.reference.name,
    ),
  }));

  const renamedBindings = new Set<t.Identifier>();

  for (const { binding } of referencesWithBindings) {
    if (!binding) {
      continue;
    }

    if (t.isImportDefaultSpecifier(binding.path.node)) {
      if (binding.path.node.local.name === oldName) {
        binding.path.node.local.name = newName;
        renamedBindings.add(binding.identifier);
      }

      continue;
    }

    if (t.isImportSpecifier(binding.path.node)) {
      const { imported, local } = binding.path.node;

      if (
        t.isIdentifier(imported) &&
        imported.name === oldName
      ) {
        imported.name = newName;
      }

      if (local.name === oldName) {
        local.name = newName;
        renamedBindings.add(binding.identifier);
      }
    }
  }

  for (const { binding, path } of referencesWithBindings) {
    if (!binding) {
      path.node.name = newName;
      continue;
    }

    if (t.isImportNamespaceSpecifier(binding.path.node)) {
      renameNamespaceMember(path, oldName, newName);
      continue;
    }

    const isLocalImport =
      t.isImportSpecifier(binding.path.node) ||
      t.isImportDefaultSpecifier(binding.path.node);

    if (
      !isLocalImport ||
      renamedBindings.has(binding.identifier)
    ) {
      path.node.name = newName;
    }
  }

  // Update re-export declarations selected by repository resolution.
  if (exportedNames.length > 0) {
    const selectedExports = new Set(exportedNames);

    traverse(document.ast, {
      ExportSpecifier(path) {
        if (!selectedExports.has(getExportedName(path.node))) {
          return;
        }

        renameReExportSpecifier(
          path,
          oldName,
          newName,
        );
      },
    });
  }

  // Rename the original declaration and its local exports.
  if (symbol) {
    traverse(document.ast, {
      Identifier(path) {
        if (matchesLocation(path.node.loc, symbol.location)) {
          path.node.name = newName;
        }
      },

      ExportSpecifier(path) {
        const binding = path.scope.getBinding(
          path.node.local.name,
        );

        if (
          !binding ||
          !matchesLocation(
            binding.identifier.loc,
            symbol.location,
          )
        ) {
          return;
        }

        path.node.local.name = newName;

        if (
          t.isIdentifier(path.node.exported) &&
          path.node.exported.name === oldName
        ) {
          path.node.exported.name = newName;
        }
      },

      ExportDefaultDeclaration(path) {
        if (!t.isIdentifier(path.node.declaration)) {
          return;
        }

        const binding = path.scope.getBinding(
          path.node.declaration.name,
        );

        if (
          binding &&
          matchesLocation(
            binding.identifier.loc,
            symbol.location,
          )
        ) {
          path.node.declaration.name = newName;
        }
      },
    });
  }

  return {
    path: document.file.path,
    original: document.content,
    updated: generateCode(document.ast, document.content),
  };
}
