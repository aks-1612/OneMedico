import { ApiError } from "@workspace/api-client-react";

export function getErrorMessage(err: unknown, fallback = "Something went wrong"): string {
  if (err instanceof ApiError) {
    const data = err.data as { error?: string; message?: string } | null;
    if (data?.error) return data.error;
    if (data?.message) return data.message;
    if (err.status === 400) return "Invalid input. Please check the form.";
    if (err.status === 401) return "You are not signed in.";
    if (err.status === 403) return "You don't have permission for this.";
    return `Request failed (${err.status})`;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
