import type { CoreErrorCode } from './types';

export class CoreError extends Error {
  override readonly name = 'CoreError';
  readonly code: CoreErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(
    code: CoreErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message ?? code);
    this.code = code;
    this.details = details;
  }
}

export function isCoreError(error: unknown): error is CoreError {
  return error instanceof CoreError;
}

export function assertNotAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new CoreError('CANCELLED', 'Operation was cancelled.');
  }
}
