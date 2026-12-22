import { NextRequest, NextResponse } from "next/server";
import { ejecutarConciliacionInteligente } from "@/lib/reconciliation-engine";
import {
  AliasPagadorQR,
  DocumentoFiscal,
  MovimientoBancario,
} from "@/types/finanzas";

/**
 * ENDPOINT SERVIDOR DE CONCILIACIÓN BANCARIA Y QR SIMPLE
 * Ejecuta el motor determinístico + memoria de terceros aislado por `empresaId`.
 */
export async function POST(req: NextRequest) {
  try {
    const { empresaId, movimientos, documentos, aliasQr } =
      (await req.json()) as {
        empresaId: string;
        movimientos: MovimientoBancario[];
        documentos: DocumentoFiscal[];
        aliasQr: AliasPagadorQR[];
      };

    if (!empresaId) {
      return NextResponse.json(
        { ok: false, error: "Contexto empresa_id requerido." },
        { status: 400 }
      );
    }

    const conciliados = ejecutarConciliacionInteligente(
      movimientos,
      documentos,
      aliasQr
    );

    const totalConciliados = conciliados.filter(
      (m) => m.estadoConciliacion === "CONCILIADO"
    ).length;
    const totalSugeridos = conciliados.filter(
      (m) => m.estadoConciliacion === "SUGERIDO_IA"
    ).length;

    return NextResponse.json({
      ok: true,
      empresaId,
      movimientos: conciliados,
      stats: {
        totalConciliados,
        totalSugeridos,
        pendientes: conciliados.length - totalConciliados - totalSugeridos,
      },
    });
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Error en conciliación";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
