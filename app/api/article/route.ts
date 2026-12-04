import { NextResponse } from "next/server";
import { admin, requireSession } from "@/lib/server";

function cleanBarcode(value: unknown) {
  const s = String(value ?? "").trim();
  if (!s) return null;
  if (["0", "-", "/", "n/a", "na", "nema", "bez barkoda"].includes(s.toLowerCase())) return null;
  return s;
}

export async function PATCH(req: Request) {
  try {
    await requireSession("ADMIN");
    const b = await req.json();
    const articleId = String(b?.article_id || "").trim();
    if (!articleId) return NextResponse.json({ ok: false, message: "Nedostaje artikal." }, { status: 400 });

    const hasPackaging = Object.prototype.hasOwnProperty.call(b || {}, "transportno_pakovanje");
    const packagingRaw = Number(b?.transportno_pakovanje || 0);
    const packaging = hasPackaging ? (packagingRaw > 0 ? Math.floor(packagingRaw) : null) : undefined;
    const hasBarcode = Object.prototype.hasOwnProperty.call(b || {}, "barkod");
    const barkod = hasBarcode ? cleanBarcode(b?.barkod) : undefined;
    const hasSifra = Object.prototype.hasOwnProperty.call(b || {}, "sifra");
    const hasNaziv = Object.prototype.hasOwnProperty.call(b || {}, "naziv");
    const hasJm = Object.prototype.hasOwnProperty.call(b || {}, "jm");
    const hasCena = Object.prototype.hasOwnProperty.call(b || {}, "maloprodajna_cena");
    const sifra = String(b?.sifra || "").trim();
    const naziv = String(b?.naziv || "").trim();
    const jm = String(b?.jm || "").trim().toUpperCase();
    const cena = Number(b?.maloprodajna_cena || 0);

    const { data: current, error: currentError } = await admin
      .from("cm_articles")
      .select("id,sifra,naziv,barkod,jm,maloprodajna_cena,transportno_pakovanje")
      .eq("id", articleId)
      .maybeSingle();
    if (currentError) throw currentError;
    if (!current) return NextResponse.json({ ok: false, message: "Artikal ne postoji." }, { status: 404 });

    const patch: Record<string, any> = { updated_at: new Date().toISOString() };

    if (hasPackaging) patch.transportno_pakovanje = packaging;
    if (hasNaziv) { if (!naziv) return NextResponse.json({ ok:false, message:"Naziv ne može biti prazan." }, {status:400}); patch.naziv = naziv; }
    if (hasJm) { if (!jm) return NextResponse.json({ ok:false, message:"JM ne može biti prazna." }, {status:400}); patch.jm = jm; }
    if (hasCena) { if (!Number.isFinite(cena) || cena < 0) return NextResponse.json({ ok:false, message:"Cena nije ispravna." }, {status:400}); patch.maloprodajna_cena = cena; }

    if (hasSifra) {
      if (!sifra) return NextResponse.json({ ok:false, message:"Šifra ne može biti prazna." }, {status:400});
      const { data: existingCode, error: codeErr } = await admin.from("cm_articles").select("id,sifra,naziv").eq("sifra", sifra).neq("id", articleId).maybeSingle();
      if (codeErr) throw codeErr;
      if (existingCode) return NextResponse.json({ ok:false, message:`Šifru ${sifra} već koristi ${existingCode.naziv}.` }, {status:400});
      patch.sifra = sifra;
    }

    if (hasBarcode) {
      if (!barkod) patch.barkod = null;
      else {
        const { data: existing, error: checkError } = await admin.from("cm_articles").select("id,sifra,naziv,barkod").eq("barkod", barkod).neq("id", articleId).maybeSingle();
        if (checkError) throw checkError;
        if (existing) return NextResponse.json({ ok:false, message:`Barkod ${barkod} već koristi artikal ${existing.sifra} — ${existing.naziv}.` }, {status:400});
        patch.barkod = barkod;
      }
    }

    if (Object.keys(patch).length === 1) {
      return NextResponse.json({ ok: false, message: "Nema podataka za čuvanje." }, { status: 400 });
    }

    const { error } = await admin.from("cm_articles").update(patch).eq("id", articleId);
    if (error) throw error;
    return NextResponse.json({ ok: true, transportno_pakovanje: packaging ?? current.transportno_pakovanje ?? null });
  } catch (e: any) {
    return NextResponse.json({ ok: false, message: String(e?.message || "Greška.") }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  try {
    await requireSession("ADMIN");
    const b = await req.json().catch(() => ({}));
    const articleId = String(b?.article_id || "").trim();
    if (!articleId) return NextResponse.json({ ok: false, message: "Nedostaje artikal." }, { status: 400 });

    const { data: article, error: articleError } = await admin
      .from("cm_articles")
      .select("id,sifra,naziv,active")
      .eq("id", articleId)
      .maybeSingle();
    if (articleError) throw articleError;
    if (!article) return NextResponse.json({ ok: false, message: "Artikal ne postoji." }, { status: 404 });

    const { error: updateError } = await admin
      .from("cm_articles")
      .update({ active: false, updated_at: new Date().toISOString() })
      .eq("id", articleId);
    if (updateError) throw updateError;

    return NextResponse.json({
      ok: true,
      message: `Artikal ${article.sifra} — ${article.naziv} je uklonjen iz aktivnog stanja. Istorija je sačuvana.`,
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, message: String(e?.message || "Greška pri uklanjanju artikla.") }, { status: 400 });
  }
}
