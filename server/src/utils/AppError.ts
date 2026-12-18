// An error with an HTTP status code. Throw it from controllers/services,
// e.g. `throw new AppError(404, "Product not found")`, and the error
// handler middleware turns it into a friendly JSON response.
export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}
