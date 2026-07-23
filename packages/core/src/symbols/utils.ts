// packages/core/src/symbols/utils.ts

export function symbolId(
    relativePath: string,
    name: string,
): string {
    return `${relativePath}::${name}`;
}