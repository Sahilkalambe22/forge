// path: packages\plugins\mern\src\utils\entityIds.ts

export function reactComponentEntityId(
  file: string,
  name: string,
): string {
  return `${file}#${name}`;
}

export function mongooseModelEntityId(
  file: string,
  name: string,
): string {
  return `${file}#${name}`;
}

export function expressRouteEntityId(
  file: string,
  method: string,
  path: string,
): string {
  return `${file}#${method}:${path}`;
}