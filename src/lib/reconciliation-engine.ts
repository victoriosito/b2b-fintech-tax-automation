import Papa from "papaparse";
import {
  AliasPagadorQR,
  DocumentoFiscal,
  MovimientoBancario,
} from "@/types/finanzas";
import { round2 } from "@/lib/accounting-engine";

function diferenciaDias(fechaA: string, fechaB: string): number {
  const a = new Date(fechaA).getTime();
  const b = new Date(fechaB).getTime();
  return Math.abs(Math.round((a - b) / (1000 * 60 * 60 * 24)));
}

/**
 * Motor determinístico + memoria de terceros QR Simple en 3 pasadas:
 * 1. Coincidencia exacta de monto + ventana de ±3 días + nombre/factura en glosa.
 * 2. Memoria de Pagadores QR (cuando el dueño o chofer paga desde su cuenta personal QR Simple).
 * 3. Sugerencia por monto exacto dentro de ±4 días para revisión en 1 clic.
 */
export function ejecutarConciliacionInteligente(
  movimientos: MovimientoBancario[],
  documentos: DocumentoFiscal[],
  aliasQr: AliasPagadorQR[]
): MovimientoBancario[] {
  const docsUsados = new Set<string>(
    movimientos
      .filter((m) => m.estadoConciliacion === "CONCILIADO" && m.documentoConciliadoId)
      .map((m) => m.documentoConciliadoId as string)
  );

  return movimientos.map((mov) => {
    if (mov.estadoConciliacion === "CONCILIADO") return mov;

    const esIngreso = mov.montoBs > 0;
    const montoAbs = round2(Math.abs(mov.montoBs));
    const glosaUpper = mov.glosaBancaria.toUpperCase();

    const candidatos = documentos.filter((doc) => {
      if (docsUsados.has(doc.id)) return false;
      if (doc.estado === "ANULADO_SIN") return false;
      if (esIngreso && doc.flujo !== "VENTA") return false;
      if (!esIngreso && doc.flujo !== "COMPRA") return false;
      return round2(doc.importeTotalBs) === montoAbs;
    });

    // PASADA 1: Match fuerte (Monto exacto + <=3 días + coincidencia de NIT/Nombre/Factura)
    for (const doc of candidatos) {
      const dias = diferenciaDias(mov.fecha, doc.fechaEmision);
      const palabrasRazon = doc.razonSocialContraparte
        .toUpperCase()
        .split(/\s+/)
        .filter((w) => w.length >= 4);
      const mencionaContraparte =
        palabrasRazon.some((p) => glosaUpper.includes(p)) ||
        (doc.nroFactura && glosaUpper.includes(doc.nroFactura));

      if (dias <= 3 && mencionaContraparte) {
        docsUsados.add(doc.id);
        return {
          ...mov,
          estadoConciliacion: "CONCILIADO",
          documentoConciliadoId: doc.id,
          reglaMatch: `Match exacto: monto Bs ${montoAbs.toFixed(2)} + glosa (${doc.razonSocialContraparte})`,
        };
      }
    }

    // PASADA 2: Memoria de Pagadores Terceros QR Simple
    for (const alias of aliasQr) {
      if (glosaUpper.includes(alias.patronRemitente.toUpperCase())) {
        const docPorAlias = candidatos.find(
          (d) =>
            d.nitContraparte === alias.nitAsociado &&
            diferenciaDias(mov.fecha, d.fechaEmision) <= 5
        );
        if (docPorAlias) {
          docsUsados.add(docPorAlias.id);
          return {
            ...mov,
            estadoConciliacion: "CONCILIADO",
            documentoConciliadoId: docPorAlias.id,
            reglaMatch: `Memoria QR: "${alias.patronRemitente}" paga por ${alias.razonSocialAsociada}`,
          };
        }
      }
    }

    // PASADA 3: Sugerencia por monto único en ventana cercana (±4 días)
    const cercanos = candidatos.filter(
      (d) => diferenciaDias(mov.fecha, d.fechaEmision) <= 4
    );
    if (cercanos.length === 1) {
      return {
        ...mov,
        estadoConciliacion: "SUGERIDO_IA",
        documentoConciliadoId: cercanos[0].id,
        reglaMatch: `Sugerido: único comprobante de Bs ${montoAbs.toFixed(2)} en ±4 días (${cercanos[0].razonSocialContraparte})`,
      };
    }

    return mov;
  });
}

/**
 * Normalizador CSV flexible para extractos de banca empresa en Bolivia
 * (BCP, BNB, Mercantil Santa Cruz, Bisa, Unión).
 */
export function parseExtractoCsvBoliviano(
  csvText: string,
  banco: MovimientoBancario["banco"],
  nroCuenta: string,
  cuentaPucBancoCodigo: string
): MovimientoBancario[] {
  const parsed = Papa.parse<Record<string, string>>(csvText.trim(), {
    header: true,
    skipEmptyLines: true,
  });

  return parsed.data
    .map((row, idx): MovimientoBancario | null => {
      const keys = Object.keys(row);
      const getVal = (patterns: RegExp[]) => {
        const k = keys.find((key) => patterns.some((p) => p.test(key)));
        return k ? (row[k] ?? "").trim() : "";
      };

      const fechaRaw = getVal([/fecha/i, /date/i]) || new Date().toISOString().slice(0, 10);
      // Normalizar DD/MM/YYYY a YYYY-MM-DD si viene en formato boliviano
      const partesFecha = fechaRaw.split(/[/-]/);
      const fecha =
        partesFecha.length === 3 && partesFecha[0].length <= 2
          ? `${partesFecha[2]}-${partesFecha[1].padStart(2, "0")}-${partesFecha[0].padStart(2, "0")}`
          : fechaRaw.slice(0, 10);

      const glosa =
        getVal([/glosa/i, /descrip/i, /concepto/i, /detalle/i]) || "Movimiento bancario";
      const ref = getVal([/ref/i, /doc/i, /operacion/i, /nro/i]) || `MOV-${idx + 1}`;

      const montoDirecto = getVal([/^monto$/i, /^importe$/i]);
      const abonoStr = getVal([/abono/i, /credito/i, /haber/i, /ingreso/i]);
      const debitoStr = getVal([/debito/i, /cargo/i, /debe/i, /egreso/i]);

      const limpiarNum = (s: string) =>
        Number(s.replace(/[^0-9.,-]/g, "").replace(",", ".")) || 0;

      let montoBs = 0;
      if (montoDirecto) {
        montoBs = limpiarNum(montoDirecto);
      } else {
        const abono = Math.abs(limpiarNum(abonoStr));
        const debito = Math.abs(limpiarNum(debitoStr));
        montoBs = abono > 0 ? abono : -debito;
      }

      if (montoBs === 0) return null;

      const esQrSimple = /QR|SIMPLE|ACH QR/i.test(glosa);

      return {
        id: `csv-${Date.now()}-${idx}`,
        banco,
        nroCuenta,
        cuentaPucBancoCodigo,
        fecha,
        glosaBancaria: glosa,
        referencia: ref,
        montoBs: round2(montoBs),
        esQrSimple,
        estadoConciliacion: "PENDIENTE",
      };
    })
    .filter((m): m is MovimientoBancario => m !== null);
}
