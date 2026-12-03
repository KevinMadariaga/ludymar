// Enlaces de WhatsApp (wa.me). Sin dependencias de servidor.

// Solo dígitos; un celular colombiano de 10 dígitos (3xx…) recibe el indicativo 57
export function waNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 10 && digits.startsWith("3") ? `57${digits}` : digits;
}

export function waLink(phone: string, text?: string): string {
  return `https://wa.me/${waNumber(phone)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
