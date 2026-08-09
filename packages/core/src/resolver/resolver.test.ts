// path: packages\core\src\resolver\resolver.test.ts

import { describe, expect, it } from "vitest";

import { RepositoryGraph, type RepositoryEntity } from "../graph/index.js";
import { RepositoryIntelligence } from "../intelligence/index.js";
import type { RenameOperation } from "../operations/index.js";
import { renameSymbolRepository } from "../refactor/rename/index.js";
import { createGraphNode } from "../testing/fixtures.js";
import { Project } from "../project/index.js";
import { Resolver } from "./resolver.js";

function resolve(
  source: string,
  target: string,
  entities: RepositoryEntity[] = [],
): ReturnType<Resolver["resolveNode"]>["references"] {
  const graph = new RepositoryGraph("repo");
  const targetNode = createGraphNode("src/Button.tsx", {
    content: target,
    language: "tsx",
    entities,
  });
  const sourceNode = createGraphNode("src/Home.tsx", {
    content: source,
    language: "tsx",
  });

  graph.addNode(targetNode);
  graph.addNode(sourceNode);

  return new Resolver(graph).resolveNode(sourceNode).references;
}

function reference(
  references: ReturnType<Resolver["resolveNode"]>["references"],
  name: string,
) {
  const resolved = references.find(entry => entry.reference.name === name);

  expect(resolved).toBeDefined();
  return resolved!;
}

const buttonEntity: RepositoryEntity = {
  id: "component:src/Button.tsx:Button",
  type: "component",
  name: "Button",
  file: "src/Button.tsx",
};

function createTestProject(): Project {

  return new Project({
    root: "repo",
    name: "test",
    packageManager: "npm",
    nodeVersion: "unknown",
    entryPoints: [],
    configurationFiles: [],
    metadata: {},
  });

}

describe("Resolver", () => {
  it("resolves local declarations without consulting imports", () => {
    const references = resolve(
      `function helper() {}\nhelper();`,
      "export function Button() {}",
    );

    const resolved = reference(references, "helper");

    expect(resolved.symbol?.name).toBe("helper");
    expect(resolved.symbolOwner?.document.file.path).toBe("src/Home.tsx");
  });

  it("resolves default, named, and aliased imports to their exported symbol", () => {
    const defaultImport = resolve(
      `import Button from "./Button";\n<Button />;`,
      "export default function Button() {}",
      [buttonEntity],
    );
    const namedImport = resolve(
      `import { Button } from "./Button";\nButton();`,
      "export function Button() {}",
      [buttonEntity],
    );
    const aliasedImport = resolve(
      `import { Button as PrimaryButton } from "./Button";\n<PrimaryButton />;`,
      "export function Button() {}",
      [buttonEntity],
    );

    expect(reference(defaultImport, "Button").entity).toEqual(buttonEntity);
    expect(reference(namedImport, "Button").symbol?.name).toBe("Button");
    expect(reference(aliasedImport, "PrimaryButton").symbol?.name).toBe("Button");
  });

  it("resolves namespace members and ignores the JSX member property", () => {
    const references = resolve(
      `import * as UI from "./Button";\n<UI.Button />;`,
      "export function Button() {}",
      [buttonEntity],
    );

    expect(references.map(entry => entry.reference.name)).toEqual(["UI"]);
    expect(reference(references, "UI").entity).toEqual(buttonEntity);
  });

  it("does not resolve a shadowed import to the imported entity", () => {
    const references = resolve(
      `import Button from "./Button";\nfunction Home() { const Button = createButton(); return <Button />; }`,
      "export default function Button() {}",
      [buttonEntity],
    );

    const resolved = reference(references, "Button");

    expect(resolved.symbolOwner?.document.file.path).toBe("src/Home.tsx");
    expect(resolved.entity).toBeNull();
  });

  it("keeps a shadowed import out of a repository rename", () => {
    const graph = new RepositoryGraph("repo");
    const targetNode = createGraphNode("src/Button.tsx", {
      content: "export default function Button() {}",
      language: "tsx",
      entities: [buttonEntity],
    });
    const sourceNode = createGraphNode("src/Home.tsx", {
      content: `import Button from "./Button";\nfunction Home() { const Button = createButton(); return <Button />; }`,
      language: "tsx",
    });

    graph.addNode(targetNode);
    graph.addNode(sourceNode);

    const intelligence =
      new RepositoryIntelligence(
        graph,
        new Resolver(graph),
        createTestProject(),
      );
    const operation: RenameOperation = {
      kind: "rename",
      entityId: buttonEntity.id,
      data: { newName: "Dashboard" },
    };
    const edits = renameSymbolRepository(operation, intelligence);

    expect(edits).toHaveLength(1);
    expect(edits[0]?.path).toBe("src/Button.tsx");
    expect(edits[0]?.updated).toContain("Dashboard");
  });

  it("renames only the declaration, imports, and resolved references", () => {
    const graph = new RepositoryGraph("repo");
    const targetNode = createGraphNode("src/Button.tsx", {
      content: `
export default function Button() {}
export { Button };
function helper() {
  const Button = createButton();
  return Button;
}
`,
      language: "tsx",
      entities: [buttonEntity],
    });
    const sources = [
      createGraphNode("src/DefaultHome.tsx", {
        content: `import Button from "./Button";\n<Button />;`,
        language: "tsx",
      }),
      createGraphNode("src/NamedHome.tsx", {
        content: `import { Button } from "./Button";\nButton();`,
        language: "tsx",
      }),
      createGraphNode("src/AliasedHome.tsx", {
        content: `import { Button as PrimaryButton } from "./Button";\nconst Button = createButton();\nPrimaryButton();\nButton();`,
        language: "tsx",
      }),
      createGraphNode("src/NamespaceHome.tsx", {
        content: `import * as UI from "./Button";\nconst Button = createButton();\n<UI.Button />;\nButton();`,
        language: "tsx",
      }),
    ];

    graph.addNode(targetNode);

    for (const source of sources) {
      graph.addNode(source);
    }

    const intelligence =
      new RepositoryIntelligence(
        graph,
        new Resolver(graph),
        createTestProject(),
      );
    const edits = renameSymbolRepository({
      kind: "rename",
      entityId: buttonEntity.id,
      data: { newName: "Dashboard" },
    }, intelligence);
    const output = new Map(edits.map(edit => [edit.path, edit.updated]));

    expect(output.get("src/Button.tsx")).toContain("function Dashboard()");
    expect(output.get("src/Button.tsx")).toContain("export { Dashboard };");
    expect(output.get("src/Button.tsx")).toContain("const Button = createButton()");
    expect(output.get("src/Button.tsx")).toContain("return Button;");
    expect(output.get("src/DefaultHome.tsx")).toContain("import Dashboard from \"./Button\"");
    expect(output.get("src/DefaultHome.tsx")).toContain("<Dashboard />");
    expect(output.get("src/NamedHome.tsx")).toContain("import { Dashboard } from \"./Button\"");
    expect(output.get("src/NamedHome.tsx")).toContain("Dashboard();");
    expect(output.get("src/AliasedHome.tsx")).toContain("import { Dashboard as PrimaryButton } from \"./Button\"");
    expect(output.get("src/AliasedHome.tsx")).toContain("const Button = createButton()");
    expect(output.get("src/AliasedHome.tsx")).toContain("PrimaryButton();");
    expect(output.get("src/AliasedHome.tsx")).toContain("Button();");
    expect(output.get("src/NamespaceHome.tsx")).toContain("<UI.Dashboard />");
    expect(output.get("src/NamespaceHome.tsx")).toContain("const Button = createButton()");
    expect(output.get("src/NamespaceHome.tsx")).toContain("Button();");
  });

  it("leaves unbound references unresolved", () => {
    const references = resolve(
      "missing();",
      "export function Button() {}",
    );

    expect(reference(references, "missing").symbol).toBeNull();
  });
});
