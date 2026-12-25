export function getWhatsAppNumber() {
  const fallback = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919876543210";
  if (typeof window === "undefined") return fallback;
  try {
    const settings = JSON.parse(localStorage.getItem("wishe-settings") || "{}") as { whatsapp?: string };
    return settings.whatsapp?.replace(/\D/g, "") || fallback;
  } catch { return fallback; }
}