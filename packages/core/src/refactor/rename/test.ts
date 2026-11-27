// path: packages\core\src\refactor\rename\test.ts

import { strict as assert } from "node:assert";
import type { File } from "@babel/types";

import { parseDocument } from "../../parser/index.js";
import { generateCode } from "../../parser/ast/index.js";

import {
    renameDeclaration,
    renameExports,
    renameImports,
    renameReferences,
} from "./index.js";

function transform(
    source: string,
    refactor: (
        ast: File,
        oldName: string,
        newName: string,
    ) => unknown,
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
// Function declaration
//

{
    const output = transform(
        `
function App() {
    return <div />;
}
`,
        renameDeclaration,
    );

    assert(output.includes("function Dashboard"));
}

//
// Arrow function component
//

{
    const output = transform(
        `
const App = () => {
    return <div />;
};
`,
        renameDeclaration,
    );

    assert(output.includes("const Dashboard"));
}

//
// Function expression component
//

{
    const output = transform(
        `
const App = function () {
    return <div />;
};
`,
        renameDeclaration,
    );

    assert(output.includes("const Dashboard"));
}

//
// Class component
//

{
    const output = transform(
        `
class App extends React.Component {
    render() {
        return <div />;
    }
}
`,
        renameDeclaration,
    );

    assert(output.includes("class Dashboard"));
}

//
// Default export
//

{
    const output = transform(
        `
export default App;
`,
        renameExports,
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
        renameExports,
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
        renameExports,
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
        renameImports,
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
        renameImports,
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
        renameImports,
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
        renameReferences,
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
        renameReferences,
    );

    assert(output.includes("<Dashboard></Dashboard>"));
}

//
// Variable reference
//

{
    const output = transform(
        `
const Component = App;
`,
        renameReferences,
    );

    assert(output.includes("const Component = Dashboard"));
}

//
// Function call
//

{
    const output = transform(
        `
render(App);
`,
        renameReferences,
    );

    assert(output.includes("render(Dashboard)"));
}

//
// Return statement
//

{
    const output = transform(
        `
function test() {
    return App;
}
`,
        renameReferences,
    );

    assert(output.includes("return Dashboard"));
}

//
// Object value
//

{
    const output = transform(
        `
const routes = {
    home: App,
};
`,
        renameReferences,
    );

    assert(output.includes("home: Dashboard"));
}

//
// Array element
//

{
    const output = transform(
        `
const components = [App];
`,
        renameReferences,
    );

    assert(output.includes("[Dashboard]"));
}

//
// Multiple references
//

{
    const output = transform(
        `
const Component = App;

render(App);

<App />

const pages = [App];

const routes = {
    home: App,
};

function test() {
    return App;
}
`,
        renameReferences,
    );

    assert(output.includes("const Component = Dashboard"));
    assert(output.includes("render(Dashboard)"));
    assert(output.includes("<Dashboard />"));
    assert(output.includes("[Dashboard]"));
    assert(output.includes("home: Dashboard"));
    assert(output.includes("return Dashboard"));
}

console.log("✓ React refactor tests passed");
