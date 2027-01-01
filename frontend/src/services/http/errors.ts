// Thrown when the API answers with a non-2xx status. fetch itself only
// rejects on network failures, so the service checks response.ok and throws
// this at the place the problem is found.
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}
