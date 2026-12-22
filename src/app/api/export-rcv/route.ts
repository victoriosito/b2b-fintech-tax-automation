import { NextRequest, NextResponse } from "next/server";
import { generarExcelRcvComprasSiat } from "@/lib/rcv-excel-exporter";
import { DocumentoFiscal, Empresa } from "@/types/finanzas";

export async function POST(req: NextRequest) {
  try {
    const { empresa, documentos } = (await req.json()) as {
      empresa: Empresa;
      documentos: DocumentoFiscal[];
    };

    const buffer = await generarExcelRcvComprasSiat(empresa, documentos);
    const body = new Uint8Array(buffer);

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="RCV_Compras_SIAT_${empresa.nit}.xlsx"`,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al exportar RCV SIAT";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
