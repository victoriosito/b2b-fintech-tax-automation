import { NextRequest, NextResponse } from "next/server";

/**
 * WEBHOOK OFICIAL WHATSAPP CLOUD API (META)
 * Arquitectura Paquete 1 FinShield: 1 solo número corporativo compartido.
 * Identifica la empresa PyME buscando el celular remitente (`from`) en `usuarios_empresa`.
 */
export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const expectedToken =
    process.env.WHATSAPP_VERIFY_TOKEN || "finshield_bolivia_verify_2026";

  if (mode === "subscribe" && token === expectedToken) {
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({ error: "Token de verificación inválido" }, { status: 403 });
}

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    const entry = payload?.entry?.[0];
    const change = entry?.changes?.[0]?.value;
    const message = change?.messages?.[0];

    if (!message) {
      return NextResponse.json({ received: true });
    }

    const remitenteCelular = `+${message.from}`;
    const tipoMensaje = message.type; // "image" | "document" | "text" | "interactive"

    // Flujo productivo al conectar SUPABASE_SERVICE_ROLE_KEY + WHATSAPP_ACCESS_TOKEN:
    // 1. SELECT empresa_id, nombre FROM usuarios_empresa WHERE celular_whatsapp = remitenteCelular
    // 2. Descargar media_id de Graph API -> Guardar respaldo en Cloudflare R2
    // 3. Ejecutar parseSiatXmlBolivia() o extractDocumentWithGemini()
    // 4. Responder con botones interactivos Meta: [Pagado QR/Banco] [Caja Chica] [Por Pagar]

    return NextResponse.json({
      received: true,
      tenantLookupPhone: remitenteCelular,
      messageType: tipoMensaje,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Webhook error";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
