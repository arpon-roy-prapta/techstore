// Formatting helpers used across the shop.

// 12500 -> "৳12,500"
export function formatPrice(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("en-IN")}`;
}

// A spec option for display: "16" + "GB" -> "16 GB", "true" -> "Yes"
export function formatOption(value: string, unit: string | null): string {
  if (value === "true") return "Yes";
  if (value === "false") return "No";
  return unit ? `${value} ${unit}` : value;
}
