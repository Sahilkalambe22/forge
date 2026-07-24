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

export function componentEntityId(
  file: string,
  name: string,
): string {
  return `${file}#${name}`;
}

export function modelEntityId(
  file: string,
  name: string,
): string {
  return `${file}#${name}`;
}

export function routeEntityId(
  file: string,
  method: string,
  path: string,
): string {
  return `${file}#${method}:${path}`;
}