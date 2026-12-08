import type { TOOL_ERROR_CODE } from '../consts/toolErrorCodes';

export type ToolErrorCode = (typeof TOOL_ERROR_CODE)[keyof typeof TOOL_ERROR_CODE];

export interface ProviderErrorDetails {
  status?: number | undefined; // HTTP status, when the server answered
  retryAfterMs?: number | undefined;
  isNetworkError?: boolean; // no response at all (timeout, DNS, reset): worth retrying
}

// Both SDKs (Anthropic, OpenAI) expose errors with this shape.
export interface SdkApiError {
  status?: number | undefined;
  headers?: Headers | undefined;
  message: string;
}

export interface SdkErrorGuards {
  isApiError: (e: unknown) => e is SdkApiError;
  isConnectionError: (e: unknown) => boolean;
}
