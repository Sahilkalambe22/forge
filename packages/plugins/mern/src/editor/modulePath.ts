// path: packages\plugins\mern\src\editor\modulePath.ts

import path from "node:path";

function normalPath(filePath: string): string {
    return filePath.replaceAll("\\", "/");
}

function removeExtension(filePath: string): string {
    const extension = path.extname(filePath);

    return extension
        ? filePath.slice(0, -extension.length)
        : filePath;
}

export function resolvesTo(
    source: string,
    from: string,
    target: string,
): boolean {
    if (!source.startsWith(".")) {
        return false;
    }

    return normalPath(
        removeExtension(
            path.resolve(path.dirname(from), source),
        ),
    ) === normalPath(removeExtension(target));
}

export function importSpecifier(
    from: string,
    to: string,
): string {
    const relative = removeExtension(
        path.relative(path.dirname(from), to),
    ).replaceAll(path.sep, "/");

    return relative.startsWith(".")
        ? relative
        : `./${relative}`;
}
