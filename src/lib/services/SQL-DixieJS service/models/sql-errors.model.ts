export class SqlParseError extends Error {
  override name = 'SqlParseError';
  constructor(message: string) {
    super(message);
  }
}

export class SqlValidationError extends Error {
  override name = 'SqlValidationError';
  constructor(message: string) {
    super(message);
  }
}
