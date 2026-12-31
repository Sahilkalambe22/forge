// path: packages/core/src/shared/types.ts

export interface PackageJson {
  name?: string;
  version?: string;

  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;

  engines?: {
    node?: string;
  };
}

export interface RepositoryInfo {
    name: string;
    root: string;
    packageManager: string;
    nodeVersion: string;
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
    packageManifests?: PackageManifest[];
}
export interface DetectedDependencies {
  react?: string;
  express?: string;
  mongoose?: string;
  mongodb?: string;
  node?: string;
}

export interface SourceFile {
  path: string;
  extension: string;
  size: number;
  hash?: string;
  relativePath: string;
}

export interface RepositoryIndex {
  sourceFiles: SourceFile[];
}
export interface PackageManifest {
    relativePath: string;
    main?: string;
}

export type RepositoryFileOverlay = ReadonlyMap<
    string,
    string | null
>;