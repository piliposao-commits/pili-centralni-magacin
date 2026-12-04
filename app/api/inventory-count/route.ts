import { NextResponse } from "next/server";
import { admin, requireSession } from "@/lib/server";

export async function GET() {
  try {
    await requireSession("ADMIN");
    const { data, error } = await admin
      .from("cm_inventory_history")
      .select("id,article_id,qty,counted_by,created_at,cm_articles(sifra,naziv,jm)")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) throw error;

    const groups = new Map<string, any>();
    for (const row of data || []) {
      const stamp = String(row.created_at || "");
      const key = stamp;
      if (!groups.has(key)) groups.set(key, { id: key, created_at: stamp, counted_by: row.counted_by || "Admin", lines: [] });
      const article: any = row.cm_articles || {};
      groups.get(key).lines.push({
        article_id: row.article_id,
        sifra: article.sifra || "",
        naziv: article.naziv || "Artikal",
        jm: article.jm || "KOM",
        qty: Number(row.qty || 0),
      });
    }

    return NextResponse.json({ ok: true, sessions: Array.from(groups.values()).slice(0, 50) });
  } catch (e: any) {
    return NextResponse.json({ ok: false, message: e?.message || "Greška" }, { status: e?.message === "UNAUTHORIZED" ? 401 : 400 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession("ADMIN");
    const body = await req.json();
    const lines = Array.isArray(body?.lines) ? body.lines : [];
    if (!lines.length) return NextResponse.json({ ok: false, message: "Nema stavki za popis." }, { status: 400 });

    const { data: central, error: centralErr } = await admin.from("cm_locations").select("id").eq("type", "CENTRAL").limit(1).single();
    if (centralErr) throw centralErr;

    const countedAt = new Date().toISOString();
    const rows = lines.map((x: any) => ({
      location_id: central.id,
      article_id: String(x.article_id || ""),
      qty: Number(x.qty || 0),
      updated_at: countedAt,
    }));

    if (rows.some((x: any) => !x.article_id || !Number.isFinite(x.qty) || x.qty < 0)) {
      return NextResponse.json({ ok: false, message: "Popis sadrži neispravnu količinu." }, { status: 400 });
    }

    const { error } = await admin.from("cm_stock").upsert(rows, { onConflict: "location_id,article_id" });
    if (error) throw error;

    const historyRows = rows.map((x: any) => ({
      article_id: x.article_id,
      qty: x.qty,
      counted_by: session.full_name,
      counted_by_user_id: session.id,
      created_at: countedAt,
    }));
    const { error: historyErr } = await admin.from("cm_inventory_history").insert(historyRows);
    if (historyErr) throw historyErr;

    return NextResponse.json({ ok: true, updated: rows.length, counted_at: countedAt });
  } catch (e: any) {
    return NextResponse.json({ ok: false, message: e?.message || "Greška" }, { status: 400 });
  }
}
