import { planCalendar } from "@/lib/calendarFeed";
import { dbForCalendarToken } from "@/lib/calendarToken";
import { appUrl } from "@/lib/appUrl";

/**
 * El plan como calendario suscrito (/api/calendario/cal_….ics). La app Calendario lo pide sola cada cierto tiempo,
 * sin cookie de sesión: la clave va en la dirección (Tú → «En el calendario del móvil»). Solo lectura.
 */
export async function GET(_: Request, { params }: RouteContext<"/api/calendario/[archivo]">) {
  const token = (await params).archivo.replace(/\.ics$/, "");
  const db = await dbForCalendarToken(token);
  const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" };
  if (!db) return new Response("Este enlace ya no vale. Crea uno nuevo en Zancavolt, en «Tú», debajo del calendario.", { status: 404, headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(planCalendar(db, new Date(), appUrl()), {
    headers: { ...headers, "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="zancavolt.ics"' },
  });
}
