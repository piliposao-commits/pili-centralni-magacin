const BOOKED_REQUEST_STATUSES = new Set(["POSLATO", "POSLATO_TS", "PRIMLJENO", "ZAVRSENO"]);
const BOOKED_TRANSFER_STATUSES = new Set(["POSLATO", "POSLATO_TS", "PRIMLJENO", "ZAVRSENO"]);

export type StockLedger = {
  initialMap: Map<string, number>;
  inboundMap: Map<string, number>;
  outboundMap: Map<string, number>;
  calculatedMap: Map<string, number>;
};

type DocLine = { article_id?: string | null; qty?: number | string | null };
type LedgerDoc = {
  id?: string | null;
  type?: string | null;
  status?: string | null;
  source_location_id?: string | null;
  destination_location_id?: string | null;
  document_no?: string | null;
  supplier?: string | null;
  created_at?: string | null;
  cm_document_lines?: DocLine[] | null;
};

type InventoryRow = { article_id?: string | null; qty?: number | string | null; created_at?: string | null };

function normalizedLines(doc: LedgerDoc) {
  const rows = Array.isArray(doc?.cm_document_lines) ? doc.cm_document_lines : [];
  return rows
    .map((line) => ({ article_id: String(line?.article_id || ""), qty: Number(line?.qty || 0) }))
    .filter((line) => line.article_id && Number.isFinite(line.qty) && line.qty > 0)
    .sort((a, b) => a.article_id.localeCompare(b.article_id) || a.qty - b.qty);
}

function linesSignature(doc: LedgerDoc) {
  return normalizedLines(doc).map((line) => `${line.article_id}:${line.qty.toFixed(3)}`).join("|");
}

function isAfterBaseline(articleId: string, docTime: number, baselineTimes: Map<string, number>) {
  const baselineTime = Number(baselineTimes.get(articleId) || 0);
  return docTime > baselineTime;
}

function addLinesAfterBaseline(target: Map<string, number>, doc: LedgerDoc, baselineTimes: Map<string, number>) {
  const docTime = new Date(doc.created_at || 0).getTime();
  for (const line of normalizedLines(doc)) {
    if (!isAfterBaseline(line.article_id, docTime, baselineTimes)) continue;
    target.set(line.article_id, Number(target.get(line.article_id) || 0) + line.qty);
  }
}

export async function reconcileCentralStock(admin: any, centralId: string): Promise<StockLedger> {
  const [{ data: docs, error: docsErr }, { data: articles, error: articlesErr }, countResult] = await Promise.all([
    admin
      .from("cm_documents")
      .select("id,type,status,source_location_id,destination_location_id,document_no,supplier,created_at,cm_document_lines(article_id,qty)")
      .in("type", ["ULAZ", "TREBOVANJE", "PRENOS"]),
    admin.from("cm_articles").select("id").eq("active", true),
    admin.from("cm_inventory_history").select("article_id,qty,created_at").order("created_at", { ascending: false }),
  ]);

  if (docsErr) throw docsErr;
  if (articlesErr) throw articlesErr;

  const allDocs: LedgerDoc[] = (docs || []) as LedgerDoc[];
  const inventoryRows: InventoryRow[] = countResult?.error ? [] : ((countResult?.data || []) as InventoryRow[]);

  // POSLEDNJI POPIS JE NOVA POČETNA TAČKA ZA SVAKI ARTIKAL.
  const initialMap = new Map<string, number>();
  const baselineTimes = new Map<string, number>();
  for (const row of inventoryRows) {
    const articleId = String(row.article_id || "");
    if (!articleId || baselineTimes.has(articleId)) continue; // query je DESC: prvi je poslednji popis
    initialMap.set(articleId, Number(row.qty || 0));
    baselineTimes.set(articleId, new Date(row.created_at || 0).getTime());
  }

  const inboundMap = new Map<string, number>();
  const outboundMap = new Map<string, number>();

  for (const d of allDocs) {
    const type = String(d?.type || "").toUpperCase();
    const status = String(d?.status || "").toUpperCase();
    if (
      type === "ULAZ" &&
      status === "ZAVRSENO" &&
      String(d?.destination_location_id || "") === String(centralId) &&
      String(d?.document_no || "") !== "POCETNO_STANJE" &&
      String(d?.supplier || "") !== "SISTEM_POCETNO_STANJE"
    ) addLinesAfterBaseline(inboundMap, d, baselineTimes);
  }

  const bookedRequests = allDocs
    .filter((d) => String(d?.type || "").toUpperCase() === "TREBOVANJE" && BOOKED_REQUEST_STATUSES.has(String(d?.status || "").toUpperCase()))
    .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());

  for (const request of bookedRequests) addLinesAfterBaseline(outboundMap, request, baselineTimes);

  const transfers = allDocs
    .filter((d) =>
      String(d?.type || "").toUpperCase() === "PRENOS" &&
      BOOKED_TRANSFER_STATUSES.has(String(d?.status || "").toUpperCase()) &&
      String(d?.source_location_id || "") === String(centralId)
    )
    .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());

  const usedRequestIds = new Set<string>();
  for (const transfer of transfers) {
    const transferDest = String(transfer.destination_location_id || "");
    const transferSig = linesSignature(transfer);
    const transferTime = new Date(transfer.created_at || 0).getTime();

    let pairedRequest: LedgerDoc | undefined;
    for (let i = bookedRequests.length - 1; i >= 0; i -= 1) {
      const request = bookedRequests[i];
      const requestId = String(request.id || "");
      if (!requestId || usedRequestIds.has(requestId)) continue;
      if (String(request.destination_location_id || "") !== transferDest) continue;
      if (linesSignature(request) !== transferSig) continue;
      const requestTime = new Date(request.created_at || 0).getTime();
      if (requestTime > transferTime) continue;
      pairedRequest = request;
      break;
    }
    if (pairedRequest) {
      usedRequestIds.add(String(pairedRequest.id || ""));
      continue;
    }
    addLinesAfterBaseline(outboundMap, transfer, baselineTimes);
  }

  const calculatedMap = new Map<string, number>();
  const rows = (articles || []).map((a: any) => {
    const id = String(a.id);
    const initial = Number(initialMap.get(id) || 0);
    const inbound = Number(inboundMap.get(id) || 0);
    const outbound = Number(outboundMap.get(id) || 0);
    const qty = Math.max(0, initial + inbound - outbound);
    calculatedMap.set(id, qty);
    return { location_id: centralId, article_id: id, qty, updated_at: new Date().toISOString() };
  });

  if (rows.length) {
    const { error: syncErr } = await admin.from("cm_stock").upsert(rows, { onConflict: "location_id,article_id" });
    if (syncErr) throw syncErr;
  }

  return { initialMap, inboundMap, outboundMap, calculatedMap };
}
