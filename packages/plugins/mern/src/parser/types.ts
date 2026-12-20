// path: packages\plugins\mern\src\parser\types.ts

export interface ExpressRouteMetadata {
  method: string;
  path: string;
  handler: string;
}

export interface ExpressMetadata {
  routes: ExpressRouteMetadata[];
}

export interface ReactComponentMetadata {
  name: string;

  kind:
    | "function"
    | "arrow"
    | "class";

  exported: boolean;
  defaultExport: boolean;
}

export interface ReactMetadata {
  components: ReactComponentMetadata[];
  lazyImports: string[];
}

export interface MongooseModelMetadata {
  name: string;
}

export interface MongooseMetadata {
  models: MongooseModelMetadata[];
}