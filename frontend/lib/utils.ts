let amountsHidden = false;

export function setAmountsHidden(hidden: boolean) {
  amountsHidden = hidden;
}

export function formatCurrency(amount: number): string {
  if (amountsHidden) return "Rp ••••••";

  const formatted = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);

  return formatted.replace("Rp", "Rp ");
}

export function formatDate(dateString: string): string {
  if (!dateString) return "-";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
