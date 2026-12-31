import { NextResponse } from "next/server";
import { admin, requireSession } from "@/lib/server";
import { reconcileCentralStock } from "@/lib/centralStock";

function cleanBarcode(value: unknown) {
  const s = String(value ?? "").trim();
  if (!s) return null;
  if (["0", "-", "/", "n/a", "na", "nema", "bez barkoda"].includes(s.toLowerCase())) return null;
  return s;
}

export async function POST(req: Request) {
  try {
    const session = await requireSession("ADMIN");
    const b = await req.json();
    const rawLines = Array.isArray(b?.lines) ? b.lines : [];
    if (!rawLines.length) return NextResponse.json({ ok: false, message: "Nema stavki za knjiženje." }, { status: 400 });

    const lines = rawLines.map((x: any) => ({
      sifra: String(x?.sifra ?? "").trim(),
      naziv: String(x?.naziv ?? "").trim(),
      jm: String(x?.jm ?? "KOM").trim() || "KOM",
      barkod: cleanBarcode(x?.barkod),
      kolicina: Number(x?.kolicina ?? 0),
      maloprodajna_cena: Number(x?.maloprodajna_cena ?? 0),
    }));

    const invalid = lines.find((x: any) => !x.sifra || !Number.isFinite(x.kolicina) || x.kolicina <= 0);
    if (invalid) return NextResponse.json({ ok: false, message: `Proveri stavku "${invalid?.naziv || invalid?.sifra || "bez naziva"}" — šifra i količina moraju biti ispravne.` }, { status: 400 });

    const { data: central, error: centralError } = await admin.from("cm_locations").select("id").eq("type", "CENTRAL").limit(1).maybeSingle();
    if (centralError) throw centralError;
    if (!central) throw new Error("Centralni magacin nije pronađen.");

    const { data: doc, error: docError } = await admin.from("cm_documents").insert({
      type: "ULAZ",
      status: "ZAVRSENO",
      destination_location_id: central.id,
      document_no: b?.document_no || null,
      supplier: b?.supplier || null,
      created_by: session.id,
    }).select("id").single();
    if (docError) throw docError;

    let processed = 0;
    for (const x of lines) {
      const { data: found, error: findError } = await admin.from("cm_articles").select("id,sifra,naziv,barkod,jm,maloprodajna_cena,active").eq("sifra", x.sifra).maybeSingle();
      if (findError) throw findError;

      let safeBarcode = x.barkod;
      if (safeBarcode) {
        const { data: owner, error: ownerError } = await admin.from("cm_articles").select("id,sifra").eq("barkod", safeBarcode).maybeSingle();
        if (ownerError) throw ownerError;
        if (owner && (!found || owner.id !== found.id)) safeBarcode = null;
      }

      let article: any;
      if (found) {
        const patch: any = { naziv: x.naziv || found.naziv, jm: x.jm || found.jm, active: true, updated_at: new Date().toISOString() };
        if (!found.barkod && safeBarcode) patch.barkod = safeBarcode;
        if (x.maloprodajna_cena > 0) patch.maloprodajna_cena = x.maloprodajna_cena;
        const { data: updated, error: updateError } = await admin.from("cm_articles").update(patch).eq("id", found.id).select("id,sifra,naziv,barkod,jm,maloprodajna_cena").single();
        if (updateError) throw updateError;
        article = updated;
      } else {
        const { data: created, error: createError } = await admin.from("cm_articles").insert({
          sifra: x.sifra,
          naziv: x.naziv || x.sifra,
          barkod: safeBarcode,
          jm: x.jm,
          maloprodajna_cena: x.maloprodajna_cena > 0 ? x.maloprodajna_cena : 0,
          active: true,
        }).select("id,sifra,naziv,barkod,jm,maloprodajna_cena").single();
        if (createError) throw createError;
        article = created;
      }

      const { data: cur, error: curError } = await admin.from("cm_stock").select("qty").eq("location_id", central.id).eq("article_id", article.id).maybeSingle();
      if (curError) throw curError;
      const nextQty = Number(cur?.qty || 0) + x.kolicina;
      const { error: stockError } = await admin.from("cm_stock").upsert({ location_id: central.id, article_id: article.id, qty: nextQty, updated_at: new Date().toISOString() }, { onConflict: "location_id,article_id" });
      if (stockError) throw stockError;

      const { error: lineError } = await admin.from("cm_document_lines").insert({
        document_id: doc.id,
        article_id: article.id,
        sifra: article.sifra,
        naziv: article.naziv,
        barkod: article.barkod,
        jm: article.jm,
        qty: x.kolicina,
        price: Number(article.maloprodajna_cena || 0),
      });
      if (lineError) throw lineError;
      processed += 1;
    }

    return NextResponse.json({ ok: true, document_id: doc.id, processed });
  } catch (e: any) {
    return NextResponse.json({ ok: false, message: String(e?.message || "Greška pri knjiženju ulaza robe.") }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  try {
    await requireSession("ADMIN");
    const b = await req.json();
    const documentId = String(b?.document_id || "").trim();
    const rawLines = Array.isArray(b?.lines) ? b.lines : [];
    if (!documentId || !rawLines.length) {
      return NextResponse.json({ ok: false, message: "Nedostaje kalkulacija ili stavke za ispravku." }, { status: 400 });
    }

    const { data: central, error: centralError } = await admin.from("cm_locations").select("id").eq("type", "CENTRAL").limit(1).maybeSingle();
    if (centralError) throw centralError;
    if (!central) throw new Error("Centralni magacin nije pronađen.");

    const { data: doc, error: docError } = await admin
      .from("cm_documents")
      .select("id,type,status,destination_location_id,created_at,supplier,document_no")
      .eq("id", documentId)
      .maybeSingle();
    if (docError) throw docError;
    if (!doc || String(doc.type).toUpperCase() !== "ULAZ" || String(doc.status).toUpperCase() !== "ZAVRSENO" || String(doc.destination_location_id) !== String(central.id)) {
      return NextResponse.json({ ok: false, message: "Ova kalkulacija ne može da se ispravlja." }, { status: 400 });
    }

    const { data: existingLines, error: linesError } = await admin
      .from("cm_document_lines")
      .select("id,document_id,article_id,sifra,naziv,barkod,jm,qty,price")
      .eq("document_id", documentId);
    if (linesError) throw linesError;
    const byId = new Map((existingLines || []).map((x: any) => [String(x.id), x]));

    const header: Record<string, string | null> = {};
    for (const key of ["supplier", "document_no"] as const) {
      if (typeof b[key] === "string") header[key] = b[key].trim() || null;
    }
    const originalDate = new Date(doc.created_at).toLocaleDateString("sv-SE", { timeZone: "Europe/Belgrade" });
    if (typeof b.date === "string" && b.date !== originalDate) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || !Number.isFinite(Date.parse(b.date)) || new Date(b.date).toISOString().slice(0,10) !== b.date) throw new Error("Neispravan datum kalkulacije.");
      // Do not move a document across inventory baselines without a separate review.
      const { count, error } = await admin.from("cm_inventory_history").select("id", { count: "exact", head: true }).in("article_id", (existingLines || []).map(x => x.article_id));
      if (error) throw error;
      if (count) throw new Error("Datum nije moguće menjati za artikle sa istorijom popisa bez posebne provere.");
      header.created_at = `${b.date}T12:00:00Z`;
    }
    const unchanged = rawLines.length === byId.size && new Set(rawLines.map((x: any) => String(x.id))).size === byId.size && rawLines.every((x: any) => {
      const old: any = byId.get(String(x.id));
      return old && String(x.sifra).trim() === String(old.sifra).trim() && Number(x.qty) === Number(old.qty) && Number(x.price) === Number(old.price);
    });
    async function saveHeader() {
      if (!Object.keys(header).length) return;
      const { error } = await admin.from("cm_documents").update({ ...header, updated_at: new Date().toISOString() }).eq("id", documentId);
      if (error) throw error;
    }
    if (unchanged) {
      await saveHeader();
      return NextResponse.json({ ok: true });
    }

    for (const raw of rawLines) {
      const id = String(raw?.id || "").trim();
      const sifra = String(raw?.sifra || "").trim();
      const qty = Number(raw?.qty);
      const price = Number(raw?.price);
      const old: any = byId.get(id);

      if (!old) return NextResponse.json({ ok: false, message: "Jedna stavka ne pripada ovoj kalkulaciji." }, { status: 400 });
      if (!sifra) return NextResponse.json({ ok: false, message: "Šifra artikla ne može biti prazna." }, { status: 400 });
      if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) {
        return NextResponse.json({ ok: false, message: "Količina mora biti veća od 0, a cena 0 ili više." }, { status: 400 });
      }

      let articleId = old.article_id ? String(old.article_id) : null;
      let lineNaziv = String(old.naziv || sifra);
      let lineBarkod = cleanBarcode(old.barkod);
      let lineJm = String(old.jm || "KOM");

      if (sifra !== String(old.sifra || "").trim()) {
        const { data: target, error: targetError } = await admin
          .from("cm_articles")
          .select("id,sifra,naziv,barkod,jm,maloprodajna_cena")
          .eq("sifra", sifra)
          .maybeSingle();
        if (targetError) throw targetError;

        if (target) {
          articleId = String(target.id);
          lineNaziv = String(target.naziv || lineNaziv);
          lineBarkod = cleanBarcode(target.barkod);
          lineJm = String(target.jm || lineJm);
          const { error: targetPriceError } = await admin
            .from("cm_articles")
            .update({ maloprodajna_cena: price, active: true, updated_at: new Date().toISOString() })
            .eq("id", target.id);
          if (targetPriceError) throw targetPriceError;
        } else if (old.article_id) {
          const { error: articleCodeError } = await admin
            .from("cm_articles")
            .update({ sifra, maloprodajna_cena: price, updated_at: new Date().toISOString() })
            .eq("id", old.article_id);
          if (articleCodeError) throw articleCodeError;
          articleId = String(old.article_id);
        } else {
          const { data: created, error: createError } = await admin
            .from("cm_articles")
            .insert({
              sifra,
              naziv: lineNaziv || sifra,
              barkod: lineBarkod,
              jm: lineJm || "KOM",
              maloprodajna_cena: price,
              active: true,
            })
            .select("id,sifra,naziv,barkod,jm")
            .single();
          if (createError) throw createError;
          articleId = String(created.id);
          lineNaziv = String(created.naziv || lineNaziv);
          lineBarkod = cleanBarcode(created.barkod);
          lineJm = String(created.jm || lineJm);
        }
      } else if (old.article_id) {
        const { error: articleUpdateError } = await admin
          .from("cm_articles")
          .update({ maloprodajna_cena: price, active: true, updated_at: new Date().toISOString() })
          .eq("id", old.article_id);
        if (articleUpdateError) throw articleUpdateError;
      }

      const patch: any = {
        sifra,
        qty,
        price,
        naziv: lineNaziv,
        barkod: lineBarkod,
        jm: lineJm,
      };
      if (articleId) patch.article_id = articleId;

      const { error: lineUpdateError } = await admin
        .from("cm_document_lines")
        .update(patch)
        .eq("id", id)
        .eq("document_id", documentId);
      if (lineUpdateError) throw lineUpdateError;
    }

    await reconcileCentralStock(admin, String(central.id));
    await saveHeader();
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, message: String(e?.message || "Greška pri ispravci kalkulacije.") }, { status: 400 });
  }
}


export async function DELETE(req: Request) {
  try {
    await requireSession("ADMIN");
    const b = await req.json().catch(() => ({}));
    const documentId = String(b?.document_id || "").trim();
    if (!documentId) {
      return NextResponse.json({ ok: false, message: "Nedostaje kalkulacija za brisanje." }, { status: 400 });
    }

    const { data: central, error: centralError } = await admin
      .from("cm_locations")
      .select("id")
      .eq("type", "CENTRAL")
      .limit(1)
      .maybeSingle();
    if (centralError) throw centralError;
    if (!central) throw new Error("Centralni magacin nije pronađen.");

    const { data: doc, error: docError } = await admin
      .from("cm_documents")
      .select("id,type,status,destination_location_id,document_no,supplier")
      .eq("id", documentId)
      .maybeSingle();
    if (docError) throw docError;
    if (!doc || String(doc.type).toUpperCase() !== "ULAZ") {
      return NextResponse.json({ ok: false, message: "Kalkulacija ne postoji ili nije ulaz robe." }, { status: 404 });
    }
    if (String(doc.destination_location_id || "") !== String(central.id)) {
      return NextResponse.json({ ok: false, message: "Ovaj dokument nije ulaz centralnog magacina." }, { status: 400 });
    }

    const { data: lines, error: linesError } = await admin
      .from("cm_document_lines")
      .select("article_id,sifra,naziv,qty")
      .eq("document_id", documentId);
    if (linesError) throw linesError;

    const articleIds = Array.from(new Set((lines || []).map((x: any) => String(x.article_id || "")).filter(Boolean)));

    // Brisanje dokumenta kaskadno briše njegove stavke. Stanje se zatim računa ponovo iz knjige kretanja.
    const { error: deleteDocError } = await admin.from("cm_documents").delete().eq("id", documentId);
    if (deleteDocError) throw deleteDocError;

    await reconcileCentralStock(admin, String(central.id));

    const deletedArticles: string[] = [];
    const keptArticles: string[] = [];

    for (const articleId of articleIds) {
      const { data: article } = await admin
        .from("cm_articles")
        .select("id,sifra,naziv")
        .eq("id", articleId)
        .maybeSingle();
      if (!article) continue;

      const { count: docLineCount, error: docLineCountError } = await admin
        .from("cm_document_lines")
        .select("id", { count: "exact", head: true })
        .eq("article_id", articleId);
      if (docLineCountError) throw docLineCountError;

      let inventoryHistoryCount = 0;
      const inventoryCheck = await admin
        .from("cm_inventory_history")
        .select("id", { count: "exact", head: true })
        .eq("article_id", articleId);
      if (!inventoryCheck.error) inventoryHistoryCount = Number(inventoryCheck.count || 0);
      else if (inventoryCheck.error.code !== "42P01") throw inventoryCheck.error;

      let tsMovementCount = 0;
      const tsCheck = await admin
        .from("ts_market_movements")
        .select("movement_id", { count: "exact", head: true })
        .eq("pili_article_id", articleId);
      if (!tsCheck.error) tsMovementCount = Number(tsCheck.count || 0);
      else if (tsCheck.error.code !== "42P01") throw tsCheck.error;

      const { data: stockRows, error: stockRowsError } = await admin
        .from("cm_stock")
        .select("location_id,qty")
        .eq("article_id", articleId);
      if (stockRowsError) throw stockRowsError;
      const hasNonZeroStock = (stockRows || []).some((x: any) => Math.abs(Number(x.qty || 0)) > 0.000001);

      // Artikal fizički brišemo samo ako je ova kalkulacija bila njegov jedini trag.
      // Ako je korišćen u drugom ulazu/izlazu/popisu/TS Marketu, ostaje kao master artikal.
      if (Number(docLineCount || 0) === 0 && inventoryHistoryCount === 0 && tsMovementCount === 0 && !hasNonZeroStock) {
        await admin.from("cm_stock").delete().eq("article_id", articleId);
        try { await admin.storage.from("cm-article-images").remove([articleId]); } catch {}
        const { error: articleDeleteError } = await admin.from("cm_articles").delete().eq("id", articleId);
        if (!articleDeleteError) deletedArticles.push(`${article.sifra} — ${article.naziv}`);
        else keptArticles.push(`${article.sifra} — ${article.naziv}`);
      } else {
        keptArticles.push(`${article.sifra} — ${article.naziv}`);
      }
    }

    return NextResponse.json({
      ok: true,
      deleted_document: documentId,
      deleted_articles: deletedArticles,
      kept_articles: keptArticles,
      message: keptArticles.length
        ? `Kalkulacija je obrisana i stanje je preračunato. Obrisano artikala: ${deletedArticles.length}. ${keptArticles.length} artikala je zadržano jer imaju drugu istoriju.`
        : `Kalkulacija je obrisana, stanje je preračunato i obrisani su artikli koji su postojali samo na toj kalkulaciji.`,
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, message: String(e?.message || "Greška pri brisanju kalkulacije.") }, { status: 400 });
  }
}
