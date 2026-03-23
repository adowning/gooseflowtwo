// Utility functions for formatting time values
import { format } from "date-fns";

export function formatTime(timestamp: string | Date): string {
  const date = typeof timestamp === "string" ? new Date(timestamp) : timestamp;
  if (isNaN(date.getTime())) return "Invalid Date";

  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
export function fDateTime(date: string | Date | number): string {
  if (!date) {
    return "--";
  }
  return format(new Date(date), "MMM dd, yyyy HH:mm");
}
