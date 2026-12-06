import { CONTACTS } from "@/lib/contacts";

export function POST() {
  return Response.json({ error: "Заказы принимаются по телефону", phone: CONTACTS.phone }, { status: 410 });
}
