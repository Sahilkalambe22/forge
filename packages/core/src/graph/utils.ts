// path: packages/core/src/graph/utils.ts

export function fileId(path: string): string {
  return `file:${path}`;
}

export function entityId(id: string): string {
  return `entity:${id}`;
}

export function fileRelationshipId(
    source: string,
    target: string,
): string {
    return `${source}->imports->${target}`;
}

export function entityRelationshipId(
    from: string,
    type: string,
    to: string,
): string {
    return `${from}->${type}->${to}`;
}