// path: packages/core/src/refactor/react/test.ts

import { strict as assert } from "node:assert";

import { parseDocument } from "../../parser/index.js";
import { generateCode } from "../../parser/ast/index.js";

import {
    renameComponentDeclaration,
    renameComponentExports,
    renameComponentImports,
    renameJSXReferences,
} from "./index.js";

function transform(
    source: string,
    refactor: (ast: any, oldName: string, newName: string) => unknown,
): string {

    const document = parseDocument({
        file: {
            path: "App.tsx",
            relativePath: "App.tsx",
            extension: ".tsx",
            size: source.length,
        },
        content: source,
        language: "typescript",
    });

    assert(document !== null);

    refactor(document.ast, "App", "Dashboard");

    return generateCode(document.ast);
}

//
// Declaration
//

{
    const output = transform(
        `
function App() {
    return <div />;
}
`,
        renameComponentDeclaration,
    );

    assert(output.includes("function Dashboard"));
}

//
// Default export
//

{
    const output = transform(
        `
export default App;
`,
        renameComponentExports,
    );

    assert(output.includes("export default Dashboard"));
}

//
// Named export
//

{
    const output = transform(
        `
export { App };
`,
        renameComponentExports,
    );

    assert(output.includes("export { Dashboard }"));
}

//
// Aliased export
//

{
    const output = transform(
        `
export { App as Main };
`,
        renameComponentExports,
    );

    assert(output.includes("Dashboard as Main"));
}

//
// Default import
//

{
    const output = transform(
        `
import App from "./App";
`,
        renameComponentImports,
    );

    assert(output.includes("import Dashboard"));
}

//
// Named import
//

{
    const output = transform(
        `
import { App } from "./App";
`,
        renameComponentImports,
    );

    assert(output.includes("{ Dashboard }"));
}

//
// Aliased import
//

{
    const output = transform(
        `
import { App as Main } from "./App";
`,
        renameComponentImports,
    );

    assert(output.includes("Dashboard as Main"));
}

//
// Self-closing JSX
//

{
    const output = transform(
        `
<App />
`,
        renameJSXReferences,
    );

    assert(output.includes("<Dashboard />"));
}

//
// Opening + Closing JSX
//

{
    const output = transform(
        `
<App></App>
`,
        renameJSXReferences,
    );

    assert(output.includes("<Dashboard></Dashboard>"));
}

console.log("✓ React refactor tests passed");