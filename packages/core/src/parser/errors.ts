// path: packages/core/src/parser/errors.ts

export class ParseError extends Error {
  constructor(
    public readonly file: string,
    message: string
  ) {
    super(message);
    this.name = "ParseError";
  }
}