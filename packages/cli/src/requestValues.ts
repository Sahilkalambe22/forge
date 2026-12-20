// path: packages\cli\src\requestValues.ts

export function requiredValue(
    value: string | undefined,
    label: string,
): string {
    const normalized = value
        ?.trim()
        .replace(/^['"]|['"]$/g, "")
        .trim();

    if (!normalized) {
        throw new Error(`${label} is required.`);
    }

    return normalized;
}

export function optionalValue(
    value: string | undefined,
    label: string,
): string | undefined {
    return value === undefined
        ? undefined
        : requiredValue(value, label);
}
