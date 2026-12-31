"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type User = {
  id: string;
  username: string;
  full_name: string;
  role: "ADMIN" | "MAGACIONER" | "PRODAVNICA";
};

type Stock = {
  article_id: string;
  sifra: string;
  naziv: string;
  barkod: string | null;
  jm: string;
  stanje: number;
  maloprodajna_cena?: number;
  vrednost?: number;
  image_url?: string | null;
  image_zoom?: number;
  image_x?: number;
  image_y?: number;
  initial_qty?: number;
  inbound_qty?: number;
  outbound_qty?: number;
  calculated_qty?: number;
  transportno_pakovanje?: number | null;
};

type Location = {
  id: string;
  code: string;
  name: string;
  type: string;
};

type TransferLine = {
  article_id: string;
  sifra: string;
  naziv: string;
  barkod: string | null;
  jm: string;
  qty: number;
  stock: number;
  transportno_pakovanje?: number | null;
};

type RequestLine = {
  article_id: string;
  sifra: string;
  naziv: string;
  jm: string;
  qty: number;
  transportno_pakovanje?: number | null;
};

type Req = {
  id: string;
  location_id: string;
  location_name: string;
  requested_by: string;
  status: string;
  created_at: string;
  lines: RequestLine[];
};

type InboundLine = {
  id: string;
  article_id?: string;
  sifra: string;
  naziv: string;
  barkod: string | null;
  jm: string;
  qty: number;
  price: number;
  transportno_pakovanje?: number | null;
};

type InboundDoc = {
  id: string;
  document_no: string | null;
  supplier: string | null;
  status: string;
  created_at: string;
  lines: InboundLine[];
};

type PreparedLine = RequestLine & {
  stock: number;
  sendQty: number;
  checked: boolean;
};

type HistoryEvent = {
  kind: "ULAZ" | "TREBOVANJE" | "PRENOS" | "POPIS";
  created_at: string;
  qty: number;
  delta: number | null;
  detail: string;
  status: string;
  booked?: boolean;
};

type ArticleHistory = {
  article: { id: string; sifra: string; naziv: string; barkod: string | null; jm: string };
  events: HistoryEvent[];
};

type InventorySession = {
  id: string;
  created_at: string;
  counted_by: string;
  lines: Array<{ article_id: string; sifra: string; naziv: string; jm: string; qty: number }>;
};

type ArticleEditDraft = {
  sifra: string; naziv: string; barkod: string; jm: string; maloprodajna_cena: number; transportno_pakovanje: number;
};

const money = (n: any) =>
  Number(n || 0).toLocaleString("sr-RS", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " RSD";

const qtyLabel = (n: number) =>
  Number(n || 0).toLocaleString("sr-RS", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });


const kutijeLabel = (qty: number, pakovanje?: number | null) => {
  const p = Number(pakovanje || 0);
  if (p <= 0) return "";
  const boxes = Number(qty || 0) / p;
  return `${boxes.toLocaleString("sr-RS", { maximumFractionDigits: 2 })} kutija`;
};

const articleImageKey = (x: { sifra?: string; barkod?: string | null; article_id?: string }) =>
  x.sifra ? `sifra:${x.sifra}` : x.barkod ? `barkod:${x.barkod}` : `id:${x.article_id || "unknown"}`;


function CalculationPageCard({
  file,
  index,
  canAddMore,
  onAdd,
  onRemove,
  onReplace,
}: {
  file: File;
  index: number;
  canAddMore: boolean;
  onAdd: (file?: File | null) => void;
  onRemove: () => void;
  onReplace: (file?: File | null) => void;
}) {
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div
      style={{
        position: "relative",
        borderRadius: 18,
        overflow: "hidden",
        border: "2px solid #dbe2ef",
        background: "#fff",
        minHeight: 220,
      }}
    >
      {previewUrl && (
        <img
          src={previewUrl}
          alt={`Strana ${index + 1}`}
          style={{
            display: "block",
            width: "100%",
            height: 260,
            objectFit: "cover",
            background: "#eef2f8",
          }}
        />
      )}

      <div
        style={{
          position: "absolute",
          left: 10,
          top: 10,
          background: "rgba(28,47,130,.92)",
          color: "white",
          borderRadius: 999,
          padding: "7px 11px",
          fontWeight: 1000,
          fontSize: 14,
        }}
      >
        Strana {index + 1}
      </div>

      <label
        aria-label={`Promeni stranu ${index + 1}`}
        title="Promeni ovu sliku"
        style={{
          position: "absolute",
          right: 60,
          top: 10,
          minHeight: 42,
          borderRadius: 999,
          border: "2px solid white",
          background: "rgba(239,125,0,.94)",
          color: "white",
          padding: "0 12px",
          display: "flex",
          alignItems: "center",
          fontSize: 12,
          fontWeight: 1000,
          cursor: "pointer",
        }}
      >
        ↻ PROMENI
        <input
          type="file"
          accept="image/*"
          capture="environment"
          style={{ display: "none" }}
          onChange={(e) => {
            onReplace(e.currentTarget.files?.[0]);
            e.currentTarget.value = "";
          }}
        />
      </label>

      <button
        type="button"
        aria-label={`Obriši stranu ${index + 1}`}
        title="Obriši ovu stranu"
        onClick={onRemove}
        style={{
          position: "absolute",
          right: 10,
          top: 10,
          width: 42,
          height: 42,
          borderRadius: "50%",
          border: "2px solid white",
          background: "rgba(15,23,42,.82)",
          color: "white",
          fontSize: 20,
          fontWeight: 1000,
          cursor: "pointer",
        }}
      >
        ×
      </button>

      {canAddMore && (
        <label
          aria-label="Dodaj sledeću stranu"
          title="Dodaj sledeću stranu"
          style={{
            position: "absolute",
            right: 14,
            bottom: 14,
            width: 64,
            height: 64,
            borderRadius: "50%",
            border: "4px solid white",
            background: "#ef7d00",
            color: "white",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 42,
            lineHeight: 1,
            fontWeight: 900,
            cursor: "pointer",
            boxShadow: "0 6px 20px rgba(0,0,0,.24)",
          }}
        >
          <span style={{ display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1 }}>
            <span style={{ fontSize: 40 }}>+</span>
            <span style={{ fontSize: 8, fontWeight: 1000, marginTop: 2 }}>JOŠ</span>
          </span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: "none" }}
            onChange={(e) => {
              onAdd(e.target.files?.[0]);
              e.currentTarget.value = "";
            }}
          />
        </label>
      )}

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          padding: "28px 12px 10px",
          background: "linear-gradient(transparent, rgba(0,0,0,.72))",
          color: "white",
          fontSize: 12,
          fontWeight: 800,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {file.name}
      </div>
    </div>
  );
}


export default function Page() {
  const [user, setUser] = useState<User | null>(null);
  const [login, setLogin] = useState({ username: "", password: "" });
  const [loginBusy, setLoginBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState("menu");
  const [stock, setStock] = useState<Stock[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [requests, setRequests] = useState<Req[]>([]);
  const [inboundDocs, setInboundDocs] = useState<InboundDoc[]>([]);
  const [openInboundId, setOpenInboundId] = useState<string | null>(null);
  const [editingInboundHeader, setEditingInboundHeader] = useState({ supplier: "", document_no: "", date: "" });
  const [editingInboundId, setEditingInboundId] = useState<string | null>(null);
  const [editingInboundLines, setEditingInboundLines] = useState<InboundLine[]>([]);
  const [savingInboundCorrection, setSavingInboundCorrection] = useState(false);
  const [deletingInboundId, setDeletingInboundId] = useState<string | null>(null);
  const [deletingArticleId, setDeletingArticleId] = useState<string | null>(null);
  const [dest, setDest] = useState("");
  const [search, setSearch] = useState("");
  const [stockSearch, setStockSearch] = useState("");
  const [lines, setLines] = useState<TransferLine[]>([]);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<Stock | null>(null);
  const [selectedQty, setSelectedQty] = useState(1);
  const [selectedBoxQty, setSelectedBoxQty] = useState(0);
  const [images, setImages] = useState<Record<string, string>>({});

  const [activeReq, setActiveReq] = useState<Req | null>(null);
  const [adminReq, setAdminReq] = useState<Req | null>(null);
  const [prepared, setPrepared] = useState<PreparedLine[]>([]);
  const [editingLine, setEditingLine] = useState<PreparedLine | null>(null);
  const [editingQty, setEditingQty] = useState(0);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [finishingRequest, setFinishingRequest] = useState(false);

  const [scan, setScan] = useState<any>(null);
  const [scanBusy, setScanBusy] = useState(false);
  
  const [inboundBusy, setInboundBusy] = useState(false);
  const [savingArticleMeta, setSavingArticleMeta] = useState<string | null>(null);
  const [pendingArticleImages, setPendingArticleImages] = useState<Record<string, File>>({});
  const [savingArticleImage, setSavingArticleImage] = useState<string | null>(null);
const [scanFiles, setScanFiles] = useState<File[]>([]);
  const [inventoryQty, setInventoryQty] = useState<Record<string, number>>({});
  const [savingInventory, setSavingInventory] = useState(false);
  const [historyArticle, setHistoryArticle] = useState<Stock | null>(null);
  const [articleHistory, setArticleHistory] = useState<ArticleHistory | null>(null);
  const [imageAdjustArticle, setImageAdjustArticle] = useState<Stock | null>(null);
  const [imageAdjustZoom, setImageAdjustZoom] = useState(1);
  const [imageAdjustX, setImageAdjustX] = useState(0);
  const [imageAdjustY, setImageAdjustY] = useState(0);
  const [savingImageAdjust, setSavingImageAdjust] = useState(false);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [historyFilter, setHistoryFilter] = useState("SVE");
  const [notificationPermission, setNotificationPermission] = useState("default");
  const [popisUnlocked, setPopisUnlocked] = useState(false);
  const [inventorySessions, setInventorySessions] = useState<InventorySession[]>([]);
  const [expandedInventoryId, setExpandedInventoryId] = useState<string | null>(null);
  const [editArticle, setEditArticle] = useState<Stock | null>(null);
  const [editDraft, setEditDraft] = useState<ArticleEditDraft>({ sifra: "", naziv: "", barkod: "", jm: "KOM", maloprodajna_cena: 0, transportno_pakovanje: 0 });
  const [savingArticleEdit, setSavingArticleEdit] = useState(false);
  const [calculationUnlocked, setCalculationUnlocked] = useState(false);
  const alertAudioRef = useRef<HTMLAudioElement | null>(null);
  const imageMigrationRunningRef = useRef(false);

  async function migrateLocalImagesToServer(userInfo: User, rows: Stock[]) {
    if (userInfo.role !== "ADMIN" || imageMigrationRunningRef.current) return;
    let saved: Record<string, string> = {};
    try {
      saved = JSON.parse(localStorage.getItem("cm_article_images") || "{}");
    } catch {
      return;
    }
    const missing = rows.filter((x) => !x.image_url && String(saved[articleImageKey(x)] || "").startsWith("data:image/"));
    if (!missing.length) return;

    imageMigrationRunningRef.current = true;
    try {
      for (const article of missing) {
        const dataUrl = saved[articleImageKey(article)];
        try {
          const blob = await fetch(dataUrl).then((r) => r.blob());
          const ext = blob.type.includes("png") ? "png" : blob.type.includes("webp") ? "webp" : "jpg";
          const fd = new FormData();
          fd.append("article_id", article.article_id);
          fd.append("file", new File([blob], `${article.sifra || article.article_id}.${ext}`, { type: blob.type || "image/jpeg" }));
          const r = await fetch("/api/article-image", { method: "POST", body: fd });
          const j = await r.json().catch(() => null);
          if (r.ok && j?.ok && j.image_url) {
            article.image_url = j.image_url;
            saved[articleImageKey(article)] = j.image_url;
          }
        } catch {}
      }
      localStorage.setItem("cm_article_images", JSON.stringify(saved));
      setImages((prev) => ({ ...prev, ...saved }));
    } finally {
      imageMigrationRunningRef.current = false;
    }
  }

  function playRequestSound() {
    try {
      const audio = alertAudioRef.current;
      if (!audio) return;
      audio.currentTime = 0;
      void audio.play().catch(() => {});
    } catch {}
  }

  async function showRequestNotification(req: Req) {
    playRequestSound();
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const title = `Novo trebovanje — ${req.location_name}`;
    const body = `${req.requested_by || "Prodavnica"} · ${(req.lines || []).length} stavki`;
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(title, {
          body,
          icon: "/pili-logo.png",
          badge: "/pili-logo.png",
          tag: `cm-request-${req.id}`,
          data: { url: "/" },
        });
      } else {
        new Notification(title, { body, icon: "/pili-logo.png", tag: `cm-request-${req.id}` });
      }
    } catch {}
  }

  async function primeAutomaticAlerts() {
    try {
      const audio = alertAudioRef.current;
      if (audio) {
        const oldVolume = audio.volume;
        audio.volume = 0;
        await audio.play().catch(() => {});
        audio.pause();
        audio.currentTime = 0;
        audio.volume = oldVolume || 1;
      }
    } catch {}

    if (!("Notification" in window)) return;
    try {
      if (Notification.permission === "default") {
        const permission = await Notification.requestPermission();
        setNotificationPermission(permission);
      } else {
        setNotificationPermission(Notification.permission);
      }
    } catch {}
  }

  async function loadInventoryHistory() {
    try {
      const r = await fetch("/api/inventory-count", { cache: "no-store" });
      const j = await r.json();
      if (r.ok && j?.ok) setInventorySessions(j.sessions || []);
    } catch {}
  }

  async function load() {
    const r = await fetch("/api/data");
    if (r.status === 401) {
      setUser(null);
      return;
    }
    const j = await r.json();
    if (j.ok) {
      setUser(j.user);
      setStock(j.stock || []);
      const serverImages = Object.fromEntries((j.stock || []).filter((x: any) => x.image_url).map((x: any) => [articleImageKey(x), x.image_url]));
      setImages((prev) => ({ ...prev, ...serverImages }));
      setInventoryQty(Object.fromEntries((j.stock || []).map((x: any) => [x.article_id, Number(x.stanje || 0)])));
      setLocations(j.locations || []);
      setRequests(j.requests || []);
      setInboundDocs(j.inbounds || []);
      if (j.user?.role === "ADMIN") void loadInventoryHistory();
      void migrateLocalImagesToServer(j.user, j.stock || []);
    }
  }

  useEffect(() => {
    load();
    try {
      const saved = localStorage.getItem("cm_article_images");
      if (saved) setImages(JSON.parse(saved));
      alertAudioRef.current = new Audio("/notification.wav");
      alertAudioRef.current.preload = "auto";
      if ("Notification" in window) setNotificationPermission(Notification.permission);

      // Bez dodatnog dugmeta na ekranu: prvi dodir/klik korisnika automatski
      // priprema zvuk i, ako treba, traži browser dozvolu za sistemske notifikacije.
      const activate = () => { void primeAutomaticAlerts(); };
      window.addEventListener("pointerdown", activate, { once: true });
      window.addEventListener("keydown", activate, { once: true });
      return () => {
        window.removeEventListener("pointerdown", activate);
        window.removeEventListener("keydown", activate);
      };
    } catch {}
  }, []);

  useEffect(() => {
    if (!user || user.role !== "MAGACIONER") return;
    let stopped = false;
    let initialized = false;
    const known = new Set<string>();

    const checkRequests = async () => {
      try {
        const r = await fetch("/api/request", { cache: "no-store" });
        const j = await r.json();
        if (!r.ok || !j.ok || stopped) return;
        const rows: Req[] = Array.isArray(j.requests) ? j.requests : [];
        const activeRows = rows.filter((x) => x.status === "NOVO" || x.status === "U PRIPREMI");
        setRequests(rows);
        if (!initialized) {
          activeRows.forEach((x) => known.add(x.id));
          initialized = true;
          return;
        }
        const fresh = activeRows.filter((x) => !known.has(x.id));
        activeRows.forEach((x) => known.add(x.id));
        for (const req of fresh.reverse()) {
          setMsg(`🔔 Novo trebovanje: ${req.location_name} — ${(req.lines || []).length} stavki.`);
          await showRequestNotification(req);
        }
      } catch {}
    };

    void checkRequests();
    const timer = window.setInterval(checkRequests, 8000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user || user.role !== "ADMIN") return;
    let stopped = false;
    let initialized = false;
    const known = new Set<string>();

    const checkAdminRequests = async () => {
      try {
        const r = await fetch("/api/request", { cache: "no-store" });
        const j = await r.json();
        if (!r.ok || !j.ok || stopped) return;
        const rows: Req[] = Array.isArray(j.requests) ? j.requests : [];
        const readyRows = rows.filter((x) => x.status === "NOVO" || x.status === "POSLATO");
        setRequests(rows);
        if (!initialized) {
          readyRows.forEach((x) => known.add(x.id));
          initialized = true;
          return;
        }
        const fresh = readyRows.filter((x) => !known.has(x.id));
        readyRows.forEach((x) => known.add(x.id));
        for (const req of fresh.reverse()) {
          setMsg(`🔔 Trebovanje: ${req.location_name} — ${req.status === "NOVO" ? "NOVO, spremno za štampu" : "SPAKOVANO, čeka knjiženje"}.`);
          playRequestSound();
          if ("Notification" in window && Notification.permission === "granted") {
            try {
              const title = `${req.status === "NOVO" ? "Novo trebovanje" : "Za knjiženje"} — ${req.location_name}`;
              const body = `${req.requested_by || "Prodavnica"} · ${(req.lines || []).length} stavki`;
              if ("serviceWorker" in navigator) {
                const reg = await navigator.serviceWorker.ready;
                await reg.showNotification(title, {
                  body,
                  icon: "/pili-logo.png",
                  badge: "/pili-logo.png",
                  tag: `cm-admin-${req.id}`,
                  data: { url: "/" },
                });
              } else {
                new Notification(title, { body, icon: "/pili-logo.png", tag: `cm-admin-${req.id}` });
              }
            } catch {}
          }
        }
      } catch {}
    };

    void checkAdminRequests();
    const timer = window.setInterval(checkAdminRequests, 8000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;
    if (user.role === "ADMIN" && tab === "menu") setTab("ulaz");
  }, [user, tab]);

  useEffect(() => {
    if (!user || user.role !== "MAGACIONER" || tab !== "menu") return;
    const imaAktivnih = requests.some((r) => r.status === "NOVO" || r.status === "U PRIPREMI");
    if (imaAktivnih) setTab("trebovanja");
  }, [user?.id, requests.length]);

  function saveImages(next: Record<string, string>) {
    setImages(next);
    try {
      localStorage.setItem("cm_article_images", JSON.stringify(next));
    } catch {}
  }

  async function doLogin() {
    if (loginBusy) return;
    setMsg("");
    setLoginBusy(true);
    try {
      const r = await fetch("/api/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(login),
        cache: "no-store",
      });
      let j: any = null;
      try {
        j = await r.json();
      } catch {
        j = { ok: false, message: `Login server nije vratio JSON (HTTP ${r.status}).` };
      }
      if (!r.ok || !j?.ok) {
        setMsg(j?.message || `Prijava nije uspela (HTTP ${r.status}).`);
        return;
      }
      if (j.user?.role === "PRODAVNICA") {
        window.location.href = "/trebovanje";
        return;
      }
      setUser(j.user);
      void primeAutomaticAlerts();
      await load();
    } catch (e: any) {
      setMsg(e?.message || "Ne mogu da kontaktiram login server.");
    } finally {
      setLoginBusy(false);
    }
  }

  async function openAdminRequest(r: Req) {
    setAdminReq(r);
  }

  async function bookAdminRequest(printAfter = false) {
    if (!adminReq) return;
    if (adminReq.status === "PRIMLJENO") {
      if (printAfter) window.setTimeout(() => window.print(), 80);
      return;
    }
    if (adminReq.status !== "POSLATO") {
      setMsg("Trebovanje još nije potvrđeno od magacionera.");
      return;
    }

    const res = await fetch("/api/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "status", request_id: adminReq.id, status: "PRIMLJENO" }),
    });
    const j = await res.json();
    if (!res.ok || !j.ok) {
      setMsg(j.message || "Greška pri knjiženju trebovanja.");
      return;
    }

    if (j.ts_market_pending || j.status === "POSLATO_TS") {
      const updated = { ...adminReq, status: "POSLATO_TS" };
      setAdminReq(updated);
      setRequests((prev) => prev.map((x) => x.id === updated.id ? updated : x));
      setMsg("✓ Poslato TS Marketu — čeka potvrdu knjiženja.");
      return;
    }

    const updated = { ...adminReq, status: "PRIMLJENO" };
    setAdminReq(updated);
    setRequests((prev) => prev.map((x) => x.id === updated.id ? updated : x));
    setMsg("✓ Trebovanje je proknjiženo.");
    if (printAfter) window.setTimeout(() => window.print(), 120);
  }

  async function archiveAdminRequest() {
    if (!adminReq) return;
    if (adminReq.status !== "PRIMLJENO") {
      setMsg("Samo već proknjiženo trebovanje može da se arhivira.");
      return;
    }

    const res = await fetch("/api/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "status", request_id: adminReq.id, status: "ZAVRSENO" }),
    });
    const j = await res.json();
    if (!res.ok || !j.ok) {
      setMsg(j.message || "Greška pri arhiviranju trebovanja.");
      return;
    }

    const updated = { ...adminReq, status: "ZAVRSENO" };
    setRequests((prev) => prev.map((x) => x.id === updated.id ? updated : x));
    setAdminReq(null);
    setMsg("✓ Trebovanje je arhivirano. Stanje robe nije promenjeno.");
  }

  function printAdminRequest() {
    // Štampa NIKADA ne menja status niti knjiži robu.
    window.print();
  }


function openImageAdjust(article: Stock) {
  setImageAdjustArticle(article);
  setImageAdjustZoom(Number(article.image_zoom || 1));
  setImageAdjustX(Number(article.image_x || 0));
  setImageAdjustY(Number(article.image_y || 0));
}

async function saveImageAdjust() {
  if (!imageAdjustArticle) return;
  setSavingImageAdjust(true);
  try {
    const r = await fetch("/api/article-image-position", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        article_id: imageAdjustArticle.article_id,
        image_zoom: imageAdjustZoom,
        image_x: imageAdjustX,
        image_y: imageAdjustY,
      }),
    });
    const j = await r.json();
    if (!r.ok || !j.ok) throw new Error(j.message || "Greška pri čuvanju podešavanja slike.");

    setStock((prev) =>
      prev.map((x) =>
        x.article_id === imageAdjustArticle.article_id
          ? { ...x, image_zoom: imageAdjustZoom, image_x: imageAdjustX, image_y: imageAdjustY }
          : x
      )
    );
    setImageAdjustArticle(null);
    setMsg("Podešavanje slike je sačuvano.");
  } catch (e: any) {
    alert(e?.message || "Greška pri čuvanju podešavanja slike.");
  } finally {
    setSavingImageAdjust(false);
  }
}

  async function openArticleHistory(article: Stock) {
    setHistoryArticle(article);
    setArticleHistory(null);
    setHistoryBusy(true);
    setHistoryFilter("SVE");
    try {
      const r = await fetch(`/api/article-history?article_id=${encodeURIComponent(article.article_id)}`, { cache: "no-store" });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.message || "Greška pri učitavanju istorije.");
      const currentQty = Number(j.current_qty ?? article.stanje ?? 0);
      setHistoryArticle((prev) => prev ? { ...prev, stanje: currentQty } : prev);
      setStock((prev) => prev.map((x) => x.article_id === article.article_id ? { ...x, stanje: currentQty } : x));
      setArticleHistory({ article: j.article, events: j.events || [] });
    } catch (e: any) {
      setMsg(e?.message || "Greška pri učitavanju istorije artikla.");
    } finally {
      setHistoryBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    setUser(null);
  }

  const stores = locations.filter((x) => x.type !== "CENTRAL");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stock.filter(
      (x) =>
        !q ||
        x.naziv.toLowerCase().includes(q) ||
        x.sifra.toLowerCase().includes(q) ||
        (x.barkod || "").includes(q)
    );
  }, [stock, search]);

  const filteredStock = useMemo(() => {
    const normalize = (value: unknown) => String(value ?? "").toLocaleLowerCase("sr-Latn").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "dj");
    const terms = normalize(stockSearch).trim().split(/\s+/).filter(Boolean);
    return stock.filter((item) => {
      const haystack = normalize(`${item.naziv} ${item.sifra} ${item.barkod || ""}`);
      return terms.every((term) => haystack.includes(term));
    });
  }, [stock, stockSearch]);

  function openArticle(s: Stock) {
    setSelectedArticle(s);
    const existing = lines.find((x) => x.article_id === s.article_id);
    setSelectedQty(existing?.qty || 1);
    setSelectedBoxQty(Number(s.transportno_pakovanje || 0) > 0 ? Number(existing?.qty || 1) / Number(s.transportno_pakovanje) : 0);
  }

  function addSelected() {
    if (!selectedArticle) return;
    const qty = Number(selectedQty || 0);
    if (qty <= 0) return setMsg("Količina mora biti veća od 0.");
    if (qty > Number(selectedArticle.stanje))
      return setMsg(
        `${selectedArticle.naziv}: na stanju je ${qtyLabel(Number(selectedArticle.stanje))} ${selectedArticle.jm}.`
      );

    const existing = lines.find((x) => x.article_id === selectedArticle.article_id);
    if (existing) {
      setLines(
        lines.map((x) =>
          x.article_id === selectedArticle.article_id ? { ...x, qty } : x
        )
      );
    } else {
      setLines([
        ...lines,
        {
          article_id: selectedArticle.article_id,
          sifra: selectedArticle.sifra,
          naziv: selectedArticle.naziv,
          barkod: selectedArticle.barkod,
          jm: selectedArticle.jm,
          qty,
          stock: Number(selectedArticle.stanje),
          transportno_pakovanje: selectedArticle.transportno_pakovanje || null,
        },
      ]);
    }
    setSelectedArticle(null);
    setMsg("");
  }

  async function finishTransfer() {
    if (!dest || !lines.length)
      return setMsg("Izaberi prodavnicu i dodaj artikle.");
    const bad = lines.find((x) => x.qty > x.stock || x.qty <= 0);
    if (bad)
      return setMsg(
        `${bad.naziv}: količina nije dozvoljena. Na stanju ${bad.stock}.`
      );

    const r = await fetch("/api/transfer", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        destination_id: dest,
        request_id: requestId,
        lines: lines.map((x) => ({ article_id: x.article_id, qty: x.qty })),
      }),
    });
    const j = await r.json();
    if (!j.ok) return setMsg(j.message);

    setMsg("Prenos je završen i stanje je ažurirano.");
    setLines([]);
    setDest("");
    setRequestId(null);
    await load();
  }

  function setArticleImage(key: string, file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || "");
      if (url) saveImages({ ...images, [key]: url });
    };
    reader.readAsDataURL(file);
  }

  async function saveArticleImage(article: Stock) {
    const file = pendingArticleImages[article.article_id];
    if (!file) return setMsg("Izaberi sliku pa klikni SAČUVAJ SLIKU.");
    setSavingArticleImage(article.article_id);
    try {
      const fd = new FormData();
      fd.append("article_id", article.article_id);
      fd.append("file", file);
      const r = await fetch("/api/article-image", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok || !j?.ok) throw new Error(j?.message || "Greška pri čuvanju slike.");
      setPendingArticleImages((prev) => { const n = { ...prev }; delete n[article.article_id]; return n; });
      setMsg("✓ Slika artikla je sačuvana. Možeš je ponovo promeniti kad god želiš.");
      await load();
    } catch (e: any) {
      const poruka = e?.message || "Greška pri čuvanju slike.";
      setMsg(`GREŠKA: ${poruka}`);
      alert(poruka);
    } finally {
      setSavingArticleImage(null);
    }
  }

  function scanItemExists(x: any) {
    const sifra = String(x?.sifra || "").trim();
    const barkod = String(x?.barkod || "").trim();
    return stock.some((s) =>
      (sifra && String(s.sifra || "").trim() === sifra) ||
      (barkod && String(s.barkod || "").trim() === barkod)
    );
  }

  function scanItemKey(x: any) {
    return articleImageKey({
      sifra: String(x?.sifra || "").trim(),
      barkod: String(x?.barkod || "").trim() || null,
    });
  }

  function openArticleEdit(article: Stock) {
    setEditArticle(article);
    setEditDraft({
      sifra: String(article.sifra || ""),
      naziv: String(article.naziv || ""),
      barkod: String(article.barkod || ""),
      jm: String(article.jm || "KOM"),
      maloprodajna_cena: Number(article.maloprodajna_cena || 0),
      transportno_pakovanje: Number(article.transportno_pakovanje || 0),
    });
  }

  async function saveArticleEdit() {
    if (!editArticle || savingArticleEdit) return;
    setSavingArticleEdit(true);
    try {
      const r = await fetch("/api/article", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          article_id: editArticle.article_id,
          sifra: editDraft.sifra,
          naziv: editDraft.naziv,
          barkod: editDraft.barkod || null,
          jm: editDraft.jm,
          maloprodajna_cena: Number(editDraft.maloprodajna_cena || 0),
          transportno_pakovanje: Number(editDraft.transportno_pakovanje || 0) > 0 ? Number(editDraft.transportno_pakovanje) : null,
        }),
      });
      const j = await r.json();
      if (!r.ok || !j?.ok) throw new Error(j?.message || "Greška pri čuvanju artikla.");

      const file = pendingArticleImages[editArticle.article_id];
      if (file) {
        const fd = new FormData();
        fd.append("article_id", editArticle.article_id);
        fd.append("file", file);
        const ir = await fetch("/api/article-image", { method: "POST", body: fd });
        const ij = await ir.json();
        if (!ir.ok || !ij?.ok) throw new Error(ij?.message || "Podaci su sačuvani, ali slika nije sačuvana.");
        setPendingArticleImages((prev) => { const next = { ...prev }; delete next[editArticle.article_id]; return next; });
      }

      setEditArticle(null);
      setMsg("✓ Artikal je izmenjen.");
      await load();
    } catch (e: any) {
      const poruka = e?.message || "Greška pri čuvanju artikla.";
      setMsg(`GREŠKA: ${poruka}`);
      alert(poruka);
    } finally {
      setSavingArticleEdit(false);
    }
  }

  async function saveArticleMeta(article_id: string, barkod: string | null) {
    setSavingArticleMeta(article_id);
    try {
      const cleaned = String(barkod || "").trim();
      const r = await fetch("/api/article", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          article_id,
          barkod: !cleaned || cleaned === "0" || cleaned === "-" ? null : cleaned,
        }),
      });
      const j = await r.json();
      if (!r.ok || !j?.ok) throw new Error(j?.message || "Greška pri čuvanju barkoda.");
      setMsg("✓ Barkod je sačuvan.");
      await load();
    } catch (e: any) {
      const poruka = e?.message || "Greška pri čuvanju barkoda.";
      setMsg(`GREŠKA: ${poruka}`);
      alert(poruka);
    } finally {
      setSavingArticleMeta(null);
    }
  }

  async function saveArticlePackaging(article_id: string, transportno_pakovanje: number | null) {
    setSavingArticleMeta(article_id);
    try {
      const r = await fetch("/api/article", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ article_id, transportno_pakovanje }),
      });
      const j = await r.json();
      if (!r.ok || !j?.ok) throw new Error(j?.message || "Greška pri čuvanju transportnog pakovanja.");
      setMsg(transportno_pakovanje ? `✓ Transportno pakovanje je sačuvano: ${transportno_pakovanje} kom/kutija.` : "✓ Transportno pakovanje je uklonjeno.");
      await load();
      setHistoryArticle((prev) => prev && prev.article_id === article_id ? { ...prev, transportno_pakovanje: transportno_pakovanje || null } : prev);
    } catch (e: any) {
      const poruka = e?.message || "Greška pri čuvanju transportnog pakovanja.";
      setMsg(`GREŠKA: ${poruka}`);
      alert(poruka);
    } finally {
      setSavingArticleMeta(null);
    }
  }

  async function openRequest(r: Req) {
    setActiveReq(r);
    setReviewOpen(false);
    if (r.status === "NOVO") {
      try {
        await fetch("/api/request", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "status", request_id: r.id, status: "U PRIPREMI" }),
        });
        setRequests((all) => all.map((x) => x.id === r.id ? { ...x, status: "U PRIPREMI" } : x));
      } catch {}
    }
    const rows = (r.lines || []).map((l) => {
      const s = stock.find((x) => x.article_id === l.article_id);
      const current = Number(s?.stanje || 0);
      const requested = Number(l.qty || 0);

      // Stanje još NIJE umanjeno dok magacioner ne potvrdi pakovanje.
      // Zato ovde proveravamo stvarno trenutno stanje centralnog magacina.
      return {
        ...l,
        stock: current,
        sendQty: Math.min(requested, current),
        checked: false,
      };
    });
    setPrepared(rows);
  }

  function togglePrepared(articleId: string) {
    setPrepared((rows) =>
      rows.map((x) => {
        if (x.article_id !== articleId) return x;
        if (x.sendQty <= 0 || x.sendQty > x.stock) return x;
        return { ...x, checked: !x.checked };
      })
    );
  }

  function openEdit(line: PreparedLine) {
    setEditingLine(line);
    setEditingQty(line.sendQty);
  }

  function saveEdit() {
    if (!editingLine) return;
    const q = Math.max(0, Number(editingQty || 0));
    if (q > editingLine.stock)
      return setMsg(
        `Ne može više od stanja: ${qtyLabel(editingLine.stock)} ${editingLine.jm}.`
      );
    setPrepared((rows) =>
      rows.map((x) =>
        x.article_id === editingLine.article_id
          ? { ...x, sendQty: q, checked: q > 0 ? x.checked : false }
          : x
      )
    );
    setEditingLine(null);
    setMsg("");
  }

  function goToReview() {
    if (!activeReq) return;
    const invalid = prepared.find((x) => x.sendQty > 0 && !x.checked);
    if (invalid)
      return setMsg(`Proveri i čekiraj stavku: ${invalid.naziv}.`);
    setReviewOpen(true);
    setMsg("");
  }

  async function finishRequestTransfer() {
    if (!activeReq || finishingRequest) return;
    const toSend = prepared.filter((x) => x.sendQty >= 0 && x.checked);
    if (!toSend.length) return setMsg("Nema čekiranih stavki za potvrdu.");

    setFinishingRequest(true);
    try {
      const r = await fetch("/api/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "pack",
          request_id: activeReq.id,
          lines: prepared.map((x) => ({ article_id: x.article_id, qty: x.checked ? x.sendQty : 0 })),
        }),
      });
      const j = await r.json();
      if (!j.ok) return setMsg(j.message || "Greška pri potvrdi pakovanja.");

      setMsg("✓ Šef magacina je potvrdio robu. Admin može da izvrši knjiženje.");
      setActiveReq(null);
      setPrepared([]);
      setReviewOpen(false);
      await load();
    } finally {
      setFinishingRequest(false);
    }
  }

  function addScanFiles(fileList?: FileList | File[] | null) {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    setMsg("");
    setScan(null);
    setCalculationUnlocked(false);

    setScanFiles((prev) => {
      const next = [...prev];
      for (const file of incoming) {
        if (!file.type.startsWith("image/")) {
          setMsg("Možeš dodati samo fotografije kalkulacije.");
          continue;
        }
        if (next.length >= 8) {
          setMsg("Najviše 8 strana može biti u jednoj kalkulaciji.");
          break;
        }
        next.push(file);
      }
      return next;
    });
  }

  function addScanFile(file?: File | null) {
    if (!file) return;
    addScanFiles([file]);
  }

  function removeScanFile(index: number) {
    setScan(null);
    setCalculationUnlocked(false);
    setScanFiles((prev) => prev.filter((_, i) => i !== index));
  }

  function replaceScanFile(index: number, file?: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMsg("Možeš izabrati samo fotografiju kalkulacije.");
      return;
    }
    setMsg("");
    setScan(null);
    setCalculationUnlocked(false);
    setScanFiles((prev) => prev.map((current, i) => (i === index ? file : current)));
  }

  function clearCalculationPhotos() {
    setScan(null);
    setCalculationUnlocked(false);
    setScanFiles([]);
    setMsg("");
  }

  async function scanCalculation() {
    if (!scanFiles.length) {
      setMsg("Dodaj bar jednu stranu kalkulacije.");
      return;
    }
    setScanBusy(true);
    setMsg("");
    const fd = new FormData();
    scanFiles.forEach((file) => fd.append("files", file));
    try {
      const r = await fetch("/api/scan-calculation", { method: "POST", body: fd });
      const j = await r.json();
      if (!j.ok) {
        setMsg(j.message || "Dokument nije pročitan.");
        return;
      }
      setScan(j);
      setCalculationUnlocked(false);
      if (Array.isArray(j.page_item_counts) && j.page_item_counts.length > 1) {
        const ukupno = (j.items || []).length;
        setMsg(`Spojeno ${j.pages} strana u jednu kalkulaciju — ${ukupno} stavki. Po stranama: ${j.page_item_counts.join(" + ")}.`);
      }
    } catch {
      setMsg("Greška pri slanju fotografija. Pokušaj ponovo.");
    } finally {
      setScanBusy(false);
    }
  }

  function unlockCalculationEditing() {
    const code = window.prompt("Unesi šifru za otključavanje količine i cene:");
    if (code === null) return;
    if (code !== "1234") {
      setCalculationUnlocked(false);
      setMsg("Pogrešna šifra. Količina i cena ostaju zaključane.");
      return;
    }
    setCalculationUnlocked(true);
    setMsg("✓ Količina i cena su otključane za ispravku ove kalkulacije.");
  }

  function lockCalculationEditing() {
    setCalculationUnlocked(false);
    setMsg("Količina i cena su ponovo zaključane.");
  }

  function beginInboundCorrection(doc: InboundDoc) {
    const code = window.prompt("Unesi šifru za otključavanje kalkulacije:");
    if (code === null) return;
    if (code !== "1234") {
      setMsg("Pogrešna šifra. Kalkulacija ostaje zaključana.");
      return;
    }
    setEditingInboundHeader({ supplier: doc.supplier || "", document_no: doc.document_no || "", date: new Date(doc.created_at).toLocaleDateString("sv-SE", { timeZone: "Europe/Belgrade" }) });
    setEditingInboundId(doc.id);
    setEditingInboundLines((doc.lines || []).map((x) => ({ ...x, qty: Number(x.qty || 0), price: Number(x.price || 0) })));
    setMsg("✓ Kalkulacija je otključana. Ispravi količinu ili cenu i sačuvaj.");
  }

  function patchInboundLine(lineId: string, key: "sifra" | "qty" | "price", value: string | number) {
    setEditingInboundLines((prev) => prev.map((x) => x.id === lineId ? { ...x, [key]: value } : x));
  }

  async function saveInboundCorrection(documentId: string) {
    if (savingInboundCorrection) return;
    const invalid = editingInboundLines.find((x) => !String(x.sifra || "").trim() || !Number.isFinite(Number(x.qty)) || Number(x.qty) <= 0 || !Number.isFinite(Number(x.price)) || Number(x.price) < 0);
    if (invalid) {
      setMsg(`Proveri stavku ${invalid.naziv || invalid.sifra}: šifra je obavezna, količina mora biti veća od 0, a cena 0 ili više.`);
      return;
    }
    setSavingInboundCorrection(true);
    setMsg("Čuvam ispravku kalkulacije...");
    try {
      const r = await fetch("/api/inbound", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          document_id: documentId,
          ...editingInboundHeader,
          lines: editingInboundLines.map((x) => ({ id: x.id, sifra: String(x.sifra || "").trim(), qty: Number(x.qty), price: Number(x.price) })),
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j?.ok) throw new Error(j?.message || "Ispravka nije sačuvana.");
      setEditingInboundId(null);
      setEditingInboundLines([]);
      setMsg("✓ Ispravka kalkulacije je sačuvana i stanje je preračunato.");
      await load();
    } catch (e: any) {
      setMsg(String(e?.message || "Greška pri čuvanju ispravke."));
    } finally {
      setSavingInboundCorrection(false);
    }
  }

  async function deleteInboundCalculation(doc: InboundDoc) {
    if (deletingInboundId) return;
    const code = window.prompt(`BRISANJE CELE KALKULACIJE\n${doc.supplier || "Dobavljač"} · ${doc.document_no || "bez broja"}\n\nUnesi šifru 1234:`);
    if (code === null) return;
    if (code !== "1234") {
      setMsg("Pogrešna šifra. Kalkulacija nije obrisana.");
      return;
    }
    if (!window.confirm("Ovo briše celu kalkulaciju, njene količine odmah skida sa stanja i briše nove artikle koji postoje samo na toj kalkulaciji. Nastaviti?")) return;

    setDeletingInboundId(doc.id);
    setMsg("Brišem kalkulaciju i preračunavam stanje...");
    try {
      const r = await fetch("/api/inbound", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ document_id: doc.id }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j?.ok) throw new Error(j?.message || "Kalkulacija nije obrisana.");
      setOpenInboundId(null);
      setEditingInboundId(null);
      setEditingInboundLines([]);
      setMsg(`✓ ${j.message || "Kalkulacija je obrisana i stanje je preračunato."}`);
      await load();
    } catch (e: any) {
      setMsg(String(e?.message || "Greška pri brisanju kalkulacije."));
    } finally {
      setDeletingInboundId(null);
    }
  }

  async function deleteArticle(article: Stock) {
    if (deletingArticleId) return;
    if (!window.confirm(`Potvrdi brisanje artikla?\n\n${article.sifra} — ${article.naziv}\n\nArtikal će nestati iz STANJA i TREBOVANJA, a stara istorija ostaje sačuvana.`)) return;

    setDeletingArticleId(article.article_id);
    setMsg("Uklanjam artikal...");
    try {
      const r = await fetch("/api/article", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ article_id: article.article_id }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j?.ok) throw new Error(j?.message || "Artikal nije uklonjen.");
      setMsg(`✓ ${j.message || "Artikal je uklonjen."}`);
      await load();
    } catch (e: any) {
      setMsg(String(e?.message || "Greška pri uklanjanju artikla."));
    } finally {
      setDeletingArticleId(null);
    }
  }

  function patchItem(i: number, k: string, v: any) {
    setScan({
      ...scan,
      items: scan.items.map((x: any, idx: number) =>
        idx === i ? { ...x, [k]: v } : x
      ),
    });
  }

  function removeScanItem(i: number) {
    const item = scan?.items?.[i];
    const naziv = item?.naziv || item?.sifra || "stavka";

    if (!confirm(`Izbaciti "${naziv}" iz ovog ulaza robe?`)) return;

    setScan((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: Array.isArray(prev.items)
          ? prev.items.filter((_: any, idx: number) => idx !== i)
          : [],
      };
    });

    setMsg(`Stavka "${naziv}" je izbačena iz ulaza robe.`);
  }

  async function confirmInbound() {
    if (inboundBusy) return;

    const items = Array.isArray(scan?.items) ? scan.items : [];
    if (!items.length) {
      setMsg("Nema stavki za knjiženje.");
      return;
    }

    setInboundBusy(true);
    setMsg("Knjiženje ulaza robe je u toku...");

    try {
      const r = await fetch("/api/inbound", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          document_no: scan.document_no,
          supplier: scan.supplier,
          lines: items.map((x: any) => ({
            ...x,
            barkod:
              !x?.barkod ||
              String(x.barkod).trim() === "0" ||
              String(x.barkod).trim() === "-"
                ? null
                : String(x.barkod).trim(),
          })),
        }),
      });

      const text = await r.text();
      let j: any = null;

      try {
        j = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(text || `Server je vratio grešku ${r.status}.`);
      }

      if (!r.ok || !j?.ok) {
        throw new Error(j?.message || `Greška pri knjiženju (${r.status}).`);
      }

      setMsg("✓ Ulaz robe je uspešno knjižen.");
      setScan(null);
      setCalculationUnlocked(false);
      setScanFiles([]);
      await load();
      alert("Ulaz robe je uspešno knjižen.");
    } catch (e: any) {
      const poruka = e?.message || "Greška pri knjiženju ulaza robe.";
      setMsg(`GREŠKA: ${poruka}`);
      alert(`GREŠKA PRI KNJIŽENJU:\n${poruka}`);
    } finally {
      setInboundBusy(false);
    }
  }

  function openAdminTab(nextTab: string) {
    if (nextTab === "popis") {
      const code = window.prompt("Unesi šifru za pristup popisu:");
      if (code !== "2709") {
        setPopisUnlocked(false);
        setMsg("Pogrešna šifra za popis.");
        return;
      }
      setPopisUnlocked(true);
      setMsg("");
      setTab("popis");
      return;
    }

    setPopisUnlocked(false);
    setTab(nextTab);
  }

  async function finishInventoryCount() {
    if (!stock.length) return setMsg("Nema artikala za popis. Prvo ubaci robu preko slike/kalkulacije.");
    setSavingInventory(true);
    setMsg("");
    const lines = stock.map((x) => ({ article_id: x.article_id, qty: Number(inventoryQty[x.article_id] ?? 0) }));
    const r = await fetch("/api/inventory-count", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lines }),
    });
    const j = await r.json();
    setSavingInventory(false);
    if (!j.ok) return setMsg(j.message || "Greška pri čuvanju popisa.");
    setMsg(`Popis robe je završen. Ovo je novo početno stanje od ovog trenutka. Ažurirano ${j.updated || 0} artikala.`);
    await load();
    await loadInventoryHistory();
  }

  if (!user)
    return (
      <main className="login">
        <section className="loginBox">
          <img src="/pili-logo.png" className="logo" alt="PILI logo" />
          <div style={{ fontWeight: 900, letterSpacing: ".1em", color: "#1c2f82" }}>
            PILI
          </div>
          <div className="h1" style={{ color: "#1c2f82" }}>
            Centralni magacin
          </div>
          <p className="muted">Prijava zaposlenih</p>
          <div className="field">
            <label>User</label>
            <input
              value={login.username}
              onChange={(e) => setLogin({ ...login, username: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Lozinka</label>
            <input
              type="password"
              value={login.password}
              onChange={(e) => setLogin({ ...login, password: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && doLogin()}
            />
          </div>
          <button
            type="button"
            className="btn"
            style={{ width: "100%", background: "#1c2f82", color: "white", opacity: loginBusy ? 0.75 : 1 }}
            onClick={() => void doLogin()}
            disabled={loginBusy}
          >
            {loginBusy ? "ULAZIM..." : "ULOGUJ SE"}
          </button>
          {msg && <div className="error">{msg}</div>}
        </section>
      </main>
    );

  const total = stock.reduce((a, x) => a + Number(x.vrednost || 0), 0);
  const currentDest = stores.find((x) => x.id === dest);
  const unopenedRequests = requests.filter((r) => r.status === "NOVO");
  const workRequests = requests.filter((r) => r.status === "NOVO" || r.status === "U PRIPREMI");
  const incomingForAdmin = requests.filter((r) => r.status === "NOVO" || r.status === "U PRIPREMI");
  const readyForAdmin = requests.filter((r) => r.status === "POSLATO");
  const tsPendingRequests = requests.filter((r) => r.status === "POSLATO_TS");
  const bookedRequests = requests.filter((r) => r.status === "PRIMLJENO");
  const archivedRequests = requests.filter((r) => r.status === "ZAVRSENO");

  return (
    <main className="page">
      <header className="top" style={{ background: "#1c2f82" }}>
        <div>
          <strong>PILI — CENTRALNI MAGACIN</strong>
          <small>
            {user.full_name} · {user.role}
          </small>
        </div>
        <button className="btn btnGhost" onClick={logout}>
          Odjava
        </button>
      </header>

      <div className="wrap">
        <section
          className="banner hero"
          style={{
            background: "linear-gradient(135deg,#1c2f82,#3147ab)",
            padding: user.role === "MAGACIONER" ? 16 : undefined,
            marginBottom: user.role === "MAGACIONER" ? 10 : undefined,
          }}
        >
          <div className="big">{user.role === "MAGACIONER" ? "MAGACIONER" : "Centralni magacin"}</div>
          <div>
            {user.role === "ADMIN"
              ? `Vrednost robe: ${money(total)}`
              : tab === "trebovanja"
                ? `Aktivna trebovanja: ${workRequests.length}`
                : tab === "izlaz"
                  ? "Direktan izlaz robe"
                  : "Izaberi: TREBOVANJA ili IZLAZ ROBE"}
          </div>
        </section>



        {user.role === "ADMIN" && (
          <div className="tabs">
            <button className={`btn ${tab === "ulaz" ? "active" : "btnGhost"}`} onClick={() => openAdminTab("ulaz")}>📷 Ulaz robe</button>
            <button className={`btn ${tab === "pocetno" ? "active" : "btnGhost"}`} onClick={() => openAdminTab("pocetno")}>📦 Početno stanje</button>
            <button className={`btn ${tab === "popis" ? "active" : "btnGhost"}`} onClick={() => openAdminTab("popis")}>🧾 Popis robe</button>
            <button className={`btn ${tab === "stanje" ? "active" : "btnGhost"}`} onClick={() => openAdminTab("stanje")}>Stanje</button>
            <button
              className="btn"
              onClick={() => openAdminTab("trebovanja")}
              style={{
                background: incomingForAdmin.length + readyForAdmin.length > 0 ? "#ef7d00" : (tab === "trebovanja" ? "#1c2f82" : "#f3f6fb"),
                color: incomingForAdmin.length + readyForAdmin.length > 0 || tab === "trebovanja" ? "white" : "#172554",
                border: incomingForAdmin.length + readyForAdmin.length > 0 ? "2px solid #d96d00" : "1px solid transparent",
                fontWeight: 1000,
              }}
            >
              {incomingForAdmin.length + readyForAdmin.length > 0 ? "📬" : "✉️"} Trebovanja
              {incomingForAdmin.length + readyForAdmin.length > 0 ? ` (${incomingForAdmin.length + readyForAdmin.length + tsPendingRequests.length})` : ""}
            </button>
          </div>
        )}

        {user.role === "MAGACIONER" && tab !== "menu" && (
          <div style={{ margin: "14px 0" }}>
            <button
              className="btn btnGhost"
              style={{ minHeight: 52, fontSize: 17, padding: "0 22px" }}
              onClick={() => { setTab("menu"); setActiveReq(null); setDest(""); setLines([]); setMsg(""); }}
            >
              ← GLAVNI MENI
            </button>
          </div>
        )}

        {user.role === "MAGACIONER" && tab === "menu" && (
          <section style={{ marginTop: 18 }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))",
                gap: 18,
              }}
            >
              <button
                onClick={() => { setTab("izlaz"); setActiveReq(null); }}
                style={{
                  minHeight: 220,
                  border: 0,
                  borderRadius: 28,
                  background: "linear-gradient(135deg,#1c2f82,#3147ab)",
                  color: "white",
                  padding: 28,
                  textAlign: "left",
                  cursor: "pointer",
                  boxShadow: "0 18px 40px #1c2f8230",
                }}
              >
                <div style={{ fontSize: 72, lineHeight: 1 }}>📦</div>
                <div style={{ fontSize: 32, fontWeight: 1000, marginTop: 18 }}>IZLAZ ROBE</div>
                <div style={{ fontSize: 17, opacity: .88, marginTop: 8 }}>Direktan izlaz robe bez trebovanja</div>
              </button>

              <button
                onClick={() => setTab("trebovanja")}
                style={{
                  minHeight: 220,
                  border: 0,
                  borderRadius: 28,
                  background: "linear-gradient(135deg,#ef7d00,#ff9d2e)",
                  color: "white",
                  padding: 28,
                  textAlign: "left",
                  cursor: "pointer",
                  position: "relative",
                  boxShadow: "0 18px 40px #ef7d0030",
                }}
              >
                {unopenedRequests.length > 0 && (
                  <div style={{ position: "absolute", top: 18, right: 18, minWidth: 50, height: 50, borderRadius: 999, background: "white", color: "#ef7d00", display: "grid", placeItems: "center", fontWeight: 1000, fontSize: 22 }}>
                    {unopenedRequests.length}
                  </div>
                )}
                <div style={{ fontSize: 72, lineHeight: 1 }}>🧾</div>
                <div style={{ fontSize: 32, fontWeight: 1000, marginTop: 18 }}>TREBOVANJA</div>
                <div style={{ fontSize: 17, opacity: .92, marginTop: 8 }}>Otvori nova trebovanja, čekiraj i spakuj</div>
              </button>
            </div>
          </section>
        )}

        {msg && (
          <div className={msg.includes("završen") || msg.includes("knjižen") || msg.includes("poslata") ? "success" : "error"}>
            {msg}
          </div>
        )}

        {user.role === "MAGACIONER" && tab === "izlaz" && (
          <>
            {!dest && <section className="banner" style={{ marginBottom: 14 }}>
              <h2 style={{ fontSize: 26 }}>1. DODIRNI PRODAVNICU</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12, marginTop: 14 }}>
                {stores.map((x) => {
                  const active = dest === x.id;
                  return (
                    <button
                      key={x.id}
                      onClick={() => { setDest(x.id); setLines([]); setRequestId(null); }}
                      style={{
                        minHeight: 130,
                        border: active ? "4px solid #ef7d00" : "2px solid #dfe5ee",
                        borderRadius: 22,
                        background: active ? "#fff7ed" : "white",
                        color: "#1c2f82",
                        cursor: "pointer",
                        fontWeight: 1000,
                        fontSize: 23,
                        boxShadow: active ? "0 10px 28px #ef7d0025" : "0 8px 20px #0000000a",
                      }}
                    >
                      <div style={{ fontSize: 40, marginBottom: 7 }}>🏪</div>
                      {x.name}
                    </button>
                  );
                })}
              </div>
            </section>}

            {dest && (
              <section
                className="banner"
                style={{
                  marginBottom: 14,
                  background: "#eef2ff",
                  border: "2px solid #1c2f82",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 900, color: "#59657a" }}>TRENUTNI PRENOS</div>
                <div style={{ fontSize: 28, fontWeight: 1000, color: "#1c2f82" }}>
                  CENTRALNI MAGACIN → {currentDest?.name}
                </div>
                <button
                  className="btn btnGhost"
                  style={{ marginTop: 10 }}
                  onClick={() => { setDest(""); setLines([]); setRequestId(null); setSearch(""); }}
                >
                  ← PROMENI PRODAVNICU
                </button>
              </section>
            )}

            {dest && (
              <section className="banner">
                <h2>2. Dodirni artikal</h2>
                <input
                  className="search"
                  placeholder="Pretraga: naziv, šifra ili barkod"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ minHeight: 54, fontSize: 17 }}
                />

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill,minmax(155px,1fr))",
                    gap: 12,
                    marginTop: 14,
                  }}
                >
                  {filtered.map((s) => {
                    const chosen = lines.find((x) => x.article_id === s.article_id);
                    return (
                      <div
                        key={s.article_id}
                        style={{
                          position: "relative",
                          border: chosen ? "3px solid #ef7d00" : "1px solid #dce2ec",
                          borderRadius: 18,
                          background: "white",
                          overflow: "hidden",
                          boxShadow: "0 6px 18px #00000010",
                        }}
                      >
                        <button
                          onClick={() => openArticle(s)}
                          style={{
                            width: "100%",
                            border: 0,
                            background: "transparent",
                            padding: 10,
                            cursor: "pointer",
                            textAlign: "center",
                            color: "inherit",
                          }}
                        >
                          <div
                            style={{
                              height: 108,
                              borderRadius: 14,
                              background: "#f5f7fb",
                              display: "grid",
                              placeItems: "center",
                              overflow: "hidden",
                              marginBottom: 8,
                            }}
                          >
                            {images[articleImageKey(s)] ? (
                              <img
                                src={images[articleImageKey(s)]}
                                alt={s.naziv}
                                style={{ width: "100%", height: "100%", objectFit: "contain" }}
                              />
                            ) : (
                              <div style={{ fontSize: 42 }}>📷</div>
                            )}
                          </div>
                          <div style={{ fontWeight: 900, minHeight: 40, lineHeight: 1.15 }}>{s.naziv}</div>
                          <div style={{ fontSize: 12, color: "#748095", marginTop: 4 }}>Šifra {s.sifra}</div>
                          <div
                            style={{
                              marginTop: 8,
                              padding: "9px 6px",
                              borderRadius: 12,
                              background: "#eef2ff",
                              fontWeight: 1000,
                              color: "#1c2f82",
                              fontSize: 18,
                            }}
                          >
                            {qtyLabel(Number(s.stanje))} {s.jm}
                          </div>
                          {chosen && (
                            <div
                              style={{
                                marginTop: 7,
                                padding: 7,
                                borderRadius: 10,
                                background: "#fff3e5",
                                color: "#a34d00",
                                fontWeight: 900,
                              }}
                            >
                              U PRENOSU: {qtyLabel(chosen.qty)} {chosen.jm}
                            </div>
                          )}
                        </button>

                        {!images[articleImageKey(s)] && (
                          <label
                            style={{
                              display: "block",
                              padding: "9px 7px",
                              textAlign: "center",
                              background: "#f8fafc",
                              borderTop: "1px solid #e5e7eb",
                              fontSize: 12,
                              fontWeight: 900,
                              color: "#1c2f82",
                              cursor: "pointer",
                            }}
                          >
                            📷 PRVI UNOS SLIKE
                            <input
                              type="file"
                              accept="image/*"
                              capture="environment"
                              style={{ display: "none" }}
                              onChange={(e) => setArticleImage(articleImageKey(s), e.target.files?.[0])}
                            />
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {dest && lines.length > 0 && (
              <section
                className="banner"
                style={{
                  position: "sticky",
                  bottom: 10,
                  zIndex: 15,
                  marginTop: 14,
                  border: "2px solid #1c2f82",
                }}
              >
                <div className="row">
                  <div className="grow">
                    <div style={{ fontWeight: 1000, fontSize: 20 }}>{lines.length} stavki u prenosu</div>
                    <div className="muted">{currentDest?.name}</div>
                  </div>
                  <button
                    className="btn"
                    style={{ background: "#ef7d00", color: "white", minHeight: 54, fontSize: 17 }}
                    onClick={finishTransfer}
                  >
                    ZAVRŠI PRENOS
                  </button>
                </div>
              </section>
            )}
          </>
        )}

        {user.role === "MAGACIONER" && tab === "trebovanja" && !activeReq && (
          <section className="banner">
            <h2>Trebovanja <span style={{fontSize:16,color:"#ef7d00"}}>· NEOTVORENA: {unopenedRequests.length}</span></h2>
            <p className="muted">Prodavnica je već unela stavke. Ti samo kontrolišeš, čekiraš i po potrebi ispravljaš količinu.</p>
            <div className="cardList" style={{ marginTop: 14 }}>
              {workRequests.length === 0 && <p className="muted">Nema aktivnih trebovanja.</p>}
              {workRequests.map((r) => (
                <button
                  key={r.id}
                  onClick={() => openRequest(r)}
                  style={{
                    width: "100%",
                    border: "2px solid #ef7d00",
                    background: "#fffaf4",
                    borderRadius: 18,
                    padding: 18,
                    textAlign: "left",
                    cursor: "pointer",
                    color: "inherit",
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 1000, color: r.status === "NOVO" ? "#ef7d00" : "#1c2f82" }}>
                    {r.status === "NOVO" ? "NEOTVORENO TREBOVANJE" : "OTVORENO · U PRIPREMI"}
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 1000, color: "#1c2f82" }}>{r.location_name}</div>
                  <div style={{ marginTop: 6, color: "#6b7280" }}>
                    {r.requested_by} · {new Date(r.created_at).toLocaleString("sr-RS")} · {(r.lines || []).length} stavki
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {user.role === "MAGACIONER" && tab === "trebovanja" && activeReq && !reviewOpen && (
          <>
            <section
              className="banner"
              style={{ background: "#fff7ed", border: "2px solid #ef7d00", marginBottom: 14 }}
            >
              <div style={{ fontSize: 13, fontWeight: 1000, color: "#c66000" }}>TREBOVANJE ZA</div>
              <div style={{ fontSize: 30, fontWeight: 1000, color: "#1c2f82" }}>{activeReq.location_name}</div>
              <div className="muted">Tražio: {activeReq.requested_by}</div>
              <button className="btn" type="button" onClick={() => window.print()}
                style={{marginTop:14,background:"#ef7d00",color:"white",fontSize:18,minHeight:52}}>
                🖨 ŠTAMPAJ TREBOVANJE / SAČUVAJ PDF
              </button>
              <div className="muted" style={{marginTop:6}}>Štampanje ne potvrđuje pakovanje i ne knjiži robu.</div>
            </section>
            <section className="printOnly">
              <div style={{textAlign:"center",marginBottom:20}}>
                <h1 style={{margin:0}}>PILI — CENTRALNI MAGACIN</h1>
                <h2 style={{margin:"8px 0"}}>TREBOVANJE — LISTA ZA ODVAJANJE ROBE</h2>
              </div>
              <div style={{marginBottom:16,lineHeight:1.65}}>
                <div><b>Prodavnica:</b> {activeReq.location_name}</div>
                <div><b>Trebuje:</b> {activeReq.requested_by}</div>
                <div><b>Datum:</b> {new Date(activeReq.created_at).toLocaleString("sr-RS")}</div>
                <div><b>Broj trebovanja:</b> {activeReq.id}</div>
              </div>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                <thead><tr>
                  {(["R. br.","Šifra", "Naziv artikla", "Barkod", "Traženo", "JM", "Odvojeno"] as const).map(h => (
                    <th key={h} style={{border:"1px solid #777",padding:7,textAlign:"left"}}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>{(activeReq.lines || []).map((l, i) => (
                  <tr key={`${l.article_id}-${i}`}>
                    <td style={{border:"1px solid #aaa",padding:7}}>{i + 1}</td>
                    <td style={{border:"1px solid #aaa",padding:7}}>{l.sifra}</td>
                    <td style={{border:"1px solid #aaa",padding:7}}>{l.naziv}</td>
                    <td style={{border:"1px solid #aaa",padding:7}}>{stock.find(a => a.article_id === l.article_id)?.barkod || "—"}</td>
                    <td style={{border:"1px solid #aaa",padding:7,textAlign:"right",fontWeight:700}}>{qtyLabel(Number(l.qty))}{Number(l.transportno_pakovanje||0)>0 ? ` · ${kutijeLabel(Number(l.qty),l.transportno_pakovanje)}` : ""}</td>
                    <td style={{border:"1px solid #aaa",padding:7}}>{l.jm}</td>
                    <td style={{border:"1px solid #aaa",padding:7,minWidth:70}}>&nbsp;</td>
                  </tr>
                ))}</tbody>
              </table>
              <div style={{marginTop:25,fontSize:12}}>Robu odvojio: _____________________ &nbsp; Datum: __________</div>
              <div style={{marginTop:16,fontSize:12}}>Šef magacina proverio: _____________________</div>
              <p style={{fontSize:11,marginTop:14}}>Dokument za pripremu robe — nije potvrda knjiženja.</p>
            </section>

            <section className="banner">
              <h2 style={{marginBottom:4}}>Pakovanje robe</h2>
              <p className="muted" style={{marginTop:0}}>
                Čekiraj artikal kada je spakovan. Cela kartica će pozeleneti da se jasno vidi dokle si stigao.
              </p>
              <div className="magPackGrid">
                {prepared.map((l) => {
                  const enough = l.stock >= l.sendQty && l.sendQty > 0;
                  return (
                    <div
                      key={l.article_id}
                      className={`magPackCard ${l.checked ? "magPackCardDone" : ""}`}
                    >
                      <div className="magPackHead">
                        <div className="magPackName">{l.naziv}</div>
                        <div className="magPackCode">Šifra {l.sifra}</div>
                      </div>

                      <div className="magPackBody">
                        <div className="magPackImageBox">
                          {images[articleImageKey(l)] ? (
                            <img
                              src={images[articleImageKey(l)]}
                              alt={l.naziv}
                              className="magPackImage"
                            />
                          ) : (
                            <div className="magPackPlaceholder">📦</div>
                          )}
                        </div>

                        <div className="magPackInfo">
                          <div className={`magPackLine ${l.sendQty !== Number(l.qty) ? "magPackChanged" : ""}`}>
                            <span>Traženo</span>
                            <div className="magPackQtyWrap">
                              {l.sendQty !== Number(l.qty) ? (
                                <>
                                  <span className="magPackOldQty">{qtyLabel(Number(l.qty))} {l.jm}</span>
                                  <b className="magPackNewQty">{qtyLabel(l.sendQty)} {l.jm}{Number(l.transportno_pakovanje||0)>0 ? ` · ${kutijeLabel(l.sendQty,l.transportno_pakovanje)}` : ""}</b>
                                </>
                              ) : (
                                <b>{qtyLabel(Number(l.qty))} {l.jm}{Number(l.transportno_pakovanje||0)>0 ? ` · ${kutijeLabel(Number(l.qty),l.transportno_pakovanje)}` : ""}</b>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="magPackActions">
                        <button
                          onClick={() => togglePrepared(l.article_id)}
                          disabled={!enough}
                          className={`magPackCheck ${l.checked ? "magPackCheckDone" : ""} ${!enough ? "magPackCheckDisabled" : ""}`}
                        >
                          {l.checked ? "✓ SPAKOVANO" : enough ? "☐ ČEKIRAJ" : "NEMA DOVOLJNO"}
                        </button>
                        <button
                          onClick={() => openEdit(l)}
                          title="Ispravi količinu"
                          className="magPackEdit"
                        >
                          ✏️
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="row" style={{ marginTop: 16 }}>
                <button className="btn btnGhost" onClick={() => { setActiveReq(null); setPrepared([]); }}>
                  ← Nazad
                </button>
                <div className="grow" />
                <button
                  className="btn"
                  style={{ background: "#ef7d00", color: "white", minHeight: 54, fontSize: 17 }}
                  onClick={goToReview}
                >
                  PREGLEDAJ SPAKOVANO →
                </button>
              </div>
            </section>
          </>
        )}

        {user.role === "MAGACIONER" && tab === "trebovanja" && activeReq && reviewOpen && (
          <section className="banner" style={{ border: "2px solid #1c2f82" }}>
            <div style={{ textAlign: "center", marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 1000, color: "#6b7280" }}>ZAVRŠNA KONTROLA</div>
              <h2 style={{ fontSize: 30, color: "#1c2f82" }}>{activeReq.location_name}</h2>
              <p className="muted">Proveri da li je ovo tačno pre završetka.</p>
            </div>

            <div className="tableWrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Artikal</th>
                    <th className="right">Traženo</th>
                    <th className="right">Poslato</th>
                    <th className="right">Razlika</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {prepared.map((l) => (
                    <tr key={l.article_id}>
                      <td><b>{l.naziv}</b><div style={{ fontSize: 12, color: "#6b7280" }}>Šifra {l.sifra}</div></td>
                      <td className="right">{qtyLabel(Number(l.qty))} {l.jm}{Number(l.transportno_pakovanje||0)>0 ? ` · ${kutijeLabel(Number(l.qty),l.transportno_pakovanje)}` : ""}</td>
                      <td className="right"><b>{qtyLabel(l.sendQty)} {l.jm}{Number(l.transportno_pakovanje||0)>0 ? ` · ${kutijeLabel(l.sendQty,l.transportno_pakovanje)}` : ""}</b></td>
                      <td className="right" style={{ color: l.sendQty < Number(l.qty) ? "#b45309" : "#166534" }}>
                        {qtyLabel(Number(l.qty) - l.sendQty)} {l.jm}
                      </td>
                      <td>{l.checked ? "✓ Provereno" : l.sendQty === 0 ? "Nema za slanje" : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="row" style={{ marginTop: 16 }}>
              <button className="btn btnGhost" onClick={() => setReviewOpen(false)}>
                ← VRATI SE I ISPRAVI
              </button>
              <div className="grow" />
              <button
                className="btn"
                style={{ background: "#15915f", color: "white", minHeight: 56, fontSize: 17 }}
                onClick={finishRequestTransfer}
                disabled={finishingRequest}
              >
                {finishingRequest ? "POTVRĐUJEM…" : "✓ ROBA SPAKOVANA / POŠALJI ADMINU"}
              </button>
            </div>
          </section>
        )}

        {editingLine && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1000,
              background: "rgba(7,16,31,.65)",
              display: "grid",
              placeItems: "center",
              padding: 16,
            }}
          >
            <div className="banner" style={{ width: "min(440px,96vw)" }}>
              <div style={{ fontSize: 13, fontWeight: 1000, color: "#ef7d00" }}>ISPRAVKA KOLIČINE</div>
              <h2>{editingLine.naziv}</h2>
              <p>Traženo: <b>{qtyLabel(Number(editingLine.qty))} {editingLine.jm}</b></p>
              <p>Na stanju: <b>{qtyLabel(editingLine.stock)} {editingLine.jm}</b></p>
              <div className="field">
                <label>Koliko stvarno šalješ?</label>
                <input
                  autoFocus
                  type="number"
                  step="0.001"
                  value={editingQty}
                  onChange={(e) => setEditingQty(Number(e.target.value))}
                  style={{ fontSize: 26, fontWeight: 1000, textAlign: "center" }}
                />
              </div>
              <div className="row">
                <button className="btn btnGhost grow" onClick={() => setEditingLine(null)}>Odustani</button>
                <button className="btn grow" style={{ background: "#ef7d00", color: "white" }} onClick={saveEdit}>SAČUVAJ</button>
              </div>
            </div>
          </div>
        )}

        {editArticle && (
          <div style={{ position:"fixed", inset:0, background:"#0009", zIndex:10020, display:"grid", placeItems:"center", padding:16 }} onClick={() => setEditArticle(null)}>
            <div style={{ width:"min(640px,96vw)", maxHeight:"92vh", overflow:"auto", background:"white", borderRadius:20, padding:18, boxShadow:"0 20px 70px #0006" }} onClick={(e)=>e.stopPropagation()}>
              <h2 style={{margin:"0 0 4px",color:"#1c2f82"}}>EDIT ARTIKLA</h2>
              <div className="muted" style={{marginBottom:14}}>Naziv, šifra, barkod, JM, cena, kutija i slika na jednom mestu.</div>
              <div style={{ height:190, borderRadius:14, background:"#f7f9fc", overflow:"hidden", display:"grid", placeItems:"center", marginBottom:12 }}>
                {(editArticle.image_url || images[articleImageKey(editArticle)]) ? <img src={editArticle.image_url || images[articleImageKey(editArticle)]} alt={editDraft.naziv} style={{width:"100%",height:"100%",objectFit:"contain",transform:`translate(${Number(editArticle.image_x||0)}%, ${Number(editArticle.image_y||0)}%) scale(${Number(editArticle.image_zoom||1)})`}}/> : <div style={{fontSize:50}}>📷</div>}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <div><label style={{fontWeight:900,fontSize:12}}>ŠIFRA</label><input value={editDraft.sifra} onChange={e=>setEditDraft({...editDraft,sifra:e.target.value})} style={{width:"100%",minHeight:44,border:"1px solid #dfe5ee",borderRadius:10,padding:"0 10px"}}/></div>
                <div><label style={{fontWeight:900,fontSize:12}}>JM</label><input value={editDraft.jm} onChange={e=>setEditDraft({...editDraft,jm:e.target.value})} style={{width:"100%",minHeight:44,border:"1px solid #dfe5ee",borderRadius:10,padding:"0 10px"}}/></div>
                <div style={{gridColumn:"1 / -1"}}><label style={{fontWeight:900,fontSize:12}}>NAZIV</label><input value={editDraft.naziv} onChange={e=>setEditDraft({...editDraft,naziv:e.target.value})} style={{width:"100%",minHeight:44,border:"1px solid #dfe5ee",borderRadius:10,padding:"0 10px"}}/></div>
                <div><label style={{fontWeight:900,fontSize:12}}>BARKOD</label><input value={editDraft.barkod} onChange={e=>setEditDraft({...editDraft,barkod:e.target.value})} style={{width:"100%",minHeight:44,border:"1px solid #dfe5ee",borderRadius:10,padding:"0 10px"}}/></div>
                <div><label style={{fontWeight:900,fontSize:12}}>MALOPRODAJNA CENA</label><input type="number" min="0" step="0.01" value={editDraft.maloprodajna_cena} onChange={e=>setEditDraft({...editDraft,maloprodajna_cena:Number(e.target.value)})} style={{width:"100%",minHeight:44,border:"1px solid #dfe5ee",borderRadius:10,padding:"0 10px"}}/></div>
                <div><label style={{fontWeight:900,fontSize:12}}>KOMADA U KUTIJI</label><input type="number" min="0" step="1" value={editDraft.transportno_pakovanje || ""} onChange={e=>setEditDraft({...editDraft,transportno_pakovanje:Number(e.target.value)})} style={{width:"100%",minHeight:44,border:"1px solid #dfe5ee",borderRadius:10,padding:"0 10px"}}/></div>
                <div style={{display:"grid",alignContent:"end"}}>
                  <label className="btn" style={{minHeight:44,background:"#ef7d00",color:"white",display:"grid",placeItems:"center",cursor:"pointer",fontWeight:1000}}>
                    {pendingArticleImages[editArticle.article_id] ? "✓ NOVA SLIKA IZABRANA" : "PROMENI SLIKU"}
                    <input type="file" accept="image/*" capture="environment" style={{display:"none"}} onChange={(e)=>{const f=e.target.files?.[0]; if(!f)return; setPendingArticleImages(prev=>({...prev,[editArticle.article_id]:f})); setArticleImage(articleImageKey(editArticle),f); e.currentTarget.value="";}}/>
                  </label>
                </div>
              </div>
              {(editArticle.image_url || images[articleImageKey(editArticle)]) && <button type="button" className="btn btnGhost" onClick={()=>{ setEditArticle(null); openImageAdjust(editArticle); }} style={{width:"100%",marginTop:10}}>PODESI ZOOM I POZICIJU SLIKE</button>}
              <div className="row" style={{marginTop:14}}>
                <button type="button" className="btn btnGhost" onClick={()=>setEditArticle(null)}>OTKAŽI</button>
                <button type="button" className="btn" disabled={savingArticleEdit} onClick={saveArticleEdit} style={{background:"#1c2f82",color:"white",flex:1}}>{savingArticleEdit ? "ČUVAM..." : "SAČUVAJ EDIT"}</button>
              </div>
            </div>
          </div>
        )}

        {imageAdjustArticle && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "#0009",
              zIndex: 9999,
              display: "grid",
              placeItems: "center",
              padding: 16,
            }}
            onClick={() => setImageAdjustArticle(null)}
          >
            <div
              style={{
                width: "min(520px, 96vw)",
                background: "white",
                borderRadius: 20,
                padding: 18,
                boxShadow: "0 20px 70px #0006",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2 style={{ margin: "0 0 4px", color: "#1c2f82" }}>Podesi sliku</h2>
              <div className="muted" style={{ marginBottom: 12 }}>
                {imageAdjustArticle.naziv} · Šifra {imageAdjustArticle.sifra}
              </div>

              <div
                style={{
                  height: 260,
                  borderRadius: 16,
                  background: "#f3f5f9",
                  overflow: "hidden",
                  display: "grid",
                  placeItems: "center",
                  border: "1px solid #dbe2ef",
                }}
              >
                <img
                  src={imageAdjustArticle.image_url || images[articleImageKey(imageAdjustArticle)]}
                  alt={imageAdjustArticle.naziv}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    transform: `translate(${imageAdjustX}%, ${imageAdjustY}%) scale(${imageAdjustZoom})`,
                    transformOrigin: "center center",
                  }}
                />
              </div>

              <div style={{ marginTop: 14 }}>
                <div style={{ fontWeight: 900, marginBottom: 5 }}>Zoom: {imageAdjustZoom.toFixed(2)}×</div>
                <input
                  type="range"
                  min="0.7"
                  max="2.2"
                  step="0.05"
                  value={imageAdjustZoom}
                  onChange={(e) => setImageAdjustZoom(Number(e.target.value))}
                  style={{ width: "100%" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
                <div>
                  <div style={{ fontWeight: 900, marginBottom: 5 }}>Levo / desno: {imageAdjustX}</div>
                  <input
                    type="range"
                    min="-50"
                    max="50"
                    step="1"
                    value={imageAdjustX}
                    onChange={(e) => setImageAdjustX(Number(e.target.value))}
                    style={{ width: "100%" }}
                  />
                </div>
                <div>
                  <div style={{ fontWeight: 900, marginBottom: 5 }}>Gore / dole: {imageAdjustY}</div>
                  <input
                    type="range"
                    min="-50"
                    max="50"
                    step="1"
                    value={imageAdjustY}
                    onChange={(e) => setImageAdjustY(Number(e.target.value))}
                    style={{ width: "100%" }}
                  />
                </div>
              </div>

              <div className="row" style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="btn btnGhost"
                  onClick={() => {
                    setImageAdjustZoom(1);
                    setImageAdjustX(0);
                    setImageAdjustY(0);
                  }}
                >
                  VRATI NA POČETNO
                </button>
                <div className="grow" />
                <button type="button" className="btn btnGhost" onClick={() => setImageAdjustArticle(null)}>
                  OTKAŽI
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={saveImageAdjust}
                  disabled={savingImageAdjust}
                  style={{ background: "#ef7d00", color: "white" }}
                >
                  {savingImageAdjust ? "ČUVAM..." : "SAČUVAJ"}
                </button>
              </div>
            </div>
          </div>
        )}

        {historyArticle && (
          <div
            onClick={() => setHistoryArticle(null)}
            style={{
              position:"fixed", inset:0, background:"rgba(15,23,42,.58)", zIndex:100,
              display:"grid", placeItems:"center", padding:16
            }}
          >
            <section
              onClick={(e) => e.stopPropagation()}
              style={{
                width:"min(900px,96vw)", maxHeight:"90vh", overflow:"auto",
                background:"white", borderRadius:24, padding:22, boxShadow:"0 25px 80px rgba(0,0,0,.28)"
              }}
            >
              <div className="row">
                <div className="grow">
                  <div style={{fontSize:12,fontWeight:1000,color:"#6b7280"}}>ISTORIJA ARTIKLA</div>
                  <h2 style={{margin:"4px 0",color:"#1c2f82"}}>{historyArticle.naziv}</h2>
                  <div className="muted">Šifra {historyArticle.sifra} · {historyArticle.barkod || "bez barkoda"}</div>
                  <div style={{marginTop:8,fontWeight:1000,color:"#1c2f82"}}>
                    Trenutno stanje: {qtyLabel(Number(historyArticle.stanje))} {historyArticle.jm}
                    {Number(historyArticle.transportno_pakovanje || 0) > 0 && (
                      <span style={{color:"#ef7d00"}}> · {kutijeLabel(Number(historyArticle.stanje), historyArticle.transportno_pakovanje)}</span>
                    )}
                  </div>
                  {user.role === "ADMIN" && (
                    <div style={{marginTop:14,padding:12,border:"2px solid #f4a340",borderRadius:14,background:"#fff8ed"}}>
                      <label style={{display:"block",fontWeight:1000,color:"#9a4b00",marginBottom:6}}>TRANSPORTNO PAKOVANJE — KOMADA U 1 KUTIJI</label>
                      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                        <input id={`pack-${historyArticle.article_id}`} type="number" min="1" step="1"
                          defaultValue={historyArticle.transportno_pakovanje || ""}
                          placeholder="npr. 12"
                          style={{flex:"1 1 160px",minHeight:44,border:"2px solid #f4a340",borderRadius:10,padding:"0 12px",fontWeight:1000,fontSize:18}} />
                        <button className="btn" disabled={savingArticleMeta===historyArticle.article_id}
                          onClick={() => {
                            const el=document.getElementById(`pack-${historyArticle.article_id}`) as HTMLInputElement|null;
                            const v=Math.floor(Number(el?.value||0));
                            saveArticlePackaging(historyArticle.article_id, v>0?v:null);
                          }} style={{background:"#ef7d00",color:"white"}}>
                          {savingArticleMeta===historyArticle.article_id ? "ČUVAM..." : "SAČUVAJ KUTIJU"}
                        </button>
                      </div>
                      <small style={{display:"block",marginTop:6,color:"#7c4a00"}}>Primer: ako je 12 kom u kutiji, 3 kutije = 36 kom.</small>
                    </div>
                  )}
                </div>
                <button className="btn btnGhost" onClick={() => setHistoryArticle(null)}>✕ ZATVORI</button>
              </div>

              <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:18}}>
                {["SVE","ULAZ","TREBOVANJE","POPIS"].map((f) => (
                  <button
                    key={f}
                    className={`btn ${historyFilter === f ? "active" : "btnGhost"}`}
                    onClick={() => setHistoryFilter(f)}
                  >
                    {f === "SVE" ? "Sve" : f === "ULAZ" ? "Ulazi" : f === "TREBOVANJE" ? "Izlazi / trebovanja" : "Popisi"}
                  </button>
                ))}
              </div>

              {historyBusy && <p className="muted" style={{marginTop:20}}>Učitavanje istorije...</p>}

              {!historyBusy && articleHistory && (
                <>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,marginTop:18}}>
                    <div style={{padding:14,borderRadius:14,background:"#ecfdf5"}}>
                      <div style={{fontSize:11,fontWeight:1000,color:"#047857"}}>UKUPNO ULAZA</div>
                      <div style={{fontSize:24,fontWeight:1000}}>+{qtyLabel(articleHistory.events.filter(e=>e.kind==="ULAZ").reduce((a,e)=>a+Number(e.qty||0),0))}</div>
                    </div>
                    <div style={{padding:14,borderRadius:14,background:"#fff7ed"}}>
                      <div style={{fontSize:11,fontWeight:1000,color:"#c2410c"}}>UKUPNO TREBOVANO</div>
                      <div style={{fontSize:24,fontWeight:1000}}>-{qtyLabel(articleHistory.events.filter(e=>e.kind==="TREBOVANJE" && e.booked !== false && ["POSLATO","POSLATO_TS","PRIMLJENO","ZAVRSENO"].includes(String(e.status||"").toUpperCase())).reduce((a,e)=>a+Number(e.qty||0),0))}</div>
                    </div>
                    <div style={{padding:14,borderRadius:14,background:"#eef2ff"}}>
                      <div style={{fontSize:11,fontWeight:1000,color:"#3730a3"}}>POSLEDNJI POPIS</div>
                      <div style={{fontSize:24,fontWeight:1000}}>
                        {(() => { const p = articleHistory.events.find(e=>e.kind==="POPIS"); return p ? qtyLabel(Number(p.qty||0)) : "—"; })()}
                      </div>
                    </div>
                  </div>

                  <div className="tableWrap" style={{marginTop:18}}>
                    <table className="table">
                      <thead><tr><th>Datum</th><th>Vrsta</th><th>Detalj</th><th>Status</th><th className="right">Količina</th></tr></thead>
                      <tbody>
                        {articleHistory.events
                          .filter((e) => historyFilter === "SVE" || e.kind === historyFilter || (historyFilter === "TREBOVANJE" && e.kind === "PRENOS"))
                          .map((e, i) => (
                            <tr key={`${e.kind}-${e.created_at}-${i}`}>
                              <td>{new Date(e.created_at).toLocaleString("sr-RS")}</td>
                              <td><b>{e.kind === "ULAZ" ? "ULAZ" : e.kind === "POPIS" ? "POPIS" : (e.booked === false || !["POSLATO","POSLATO_TS","PRIMLJENO","ZAVRSENO"].includes(String(e.status||"").toUpperCase())) ? "ČEKA PAKOVANJE" : "IZLAZ"}</b></td>
                              <td>{e.detail}</td>
                              <td>{e.status}</td>
                              <td className="right" style={{fontWeight:1000,color:e.kind==="ULAZ" ? "#16803a" : e.kind==="POPIS" ? "#1c2f82" : (e.booked === false || !["POSLATO","POSLATO_TS","PRIMLJENO","ZAVRSENO"].includes(String(e.status||"").toUpperCase())) ? "#6b7280" : "#c2410c"}}>
                                {e.kind === "POPIS"
                                  ? qtyLabel(Number(e.qty||0))
                                  : e.kind === "ULAZ"
                                    ? `+${qtyLabel(Number(e.qty||0))}`
                                    : (e.booked === false || !["POSLATO","POSLATO_TS","PRIMLJENO","ZAVRSENO"].includes(String(e.status||"").toUpperCase()))
                                      ? `${qtyLabel(Number(e.qty||0))} traženo`
                                      : `-${qtyLabel(Number(e.qty||0))}`} {historyArticle.jm}
                              </td>
                            </tr>
                          ))}
                        {articleHistory.events.filter((e) => historyFilter === "SVE" || e.kind === historyFilter || (historyFilter === "TREBOVANJE" && e.kind === "PRENOS")).length === 0 && (
                          <tr><td colSpan={5} className="muted">Nema zapisa za izabrani filter.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          </div>
        )}

        {selectedArticle && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1000,
              background: "rgba(7,16,31,.65)",
              display: "grid",
              placeItems: "center",
              padding: 16,
            }}
          >
            <div className="banner" style={{ width: "min(440px,96vw)", textAlign: "center" }}>
              <div
                style={{
                  height: 160,
                  background: "#f5f7fb",
                  borderRadius: 16,
                  display: "grid",
                  placeItems: "center",
                  overflow: "hidden",
                }}
              >
                {images[articleImageKey(selectedArticle)] ? (
                  <img
                    src={images[articleImageKey(selectedArticle)]}
                    alt={selectedArticle.naziv}
                    style={{ width: "100%", height: "100%", objectFit: "contain" }}
                  />
                ) : (
                  <div style={{ fontSize: 54 }}>📦</div>
                )}
              </div>
              <h2 style={{ marginTop: 12 }}>{selectedArticle.naziv}</h2>
              <div style={{ fontSize: 18, color: "#1c2f82", fontWeight: 900 }}>
                Na stanju: {qtyLabel(Number(selectedArticle.stanje))} {selectedArticle.jm}
                {Number(selectedArticle.transportno_pakovanje || 0) > 0 && (
                  <div style={{color:"#ef7d00",fontSize:14,marginTop:3}}>{kutijeLabel(Number(selectedArticle.stanje), selectedArticle.transportno_pakovanje)} · {selectedArticle.transportno_pakovanje} kom/kutija</div>
                )}
              </div>
              <div className="field">
                <label>Količina za slanje</label>
                <input
                  autoFocus
                  type="number"
                  step="0.001"
                  value={selectedQty}
                  onChange={(e) => {
                    const q=Number(e.target.value);
                    setSelectedQty(q);
                    if(Number(selectedArticle.transportno_pakovanje||0)>0) setSelectedBoxQty(q/Number(selectedArticle.transportno_pakovanje));
                  }}
                  style={{ fontSize: 28, fontWeight: 1000, textAlign: "center" }}
                />
              </div>
              {Number(selectedArticle.transportno_pakovanje || 0) > 0 && (
                <div className="field">
                  <label>Kutija ({selectedArticle.transportno_pakovanje} kom/kutija)</label>
                  <input type="number" min="0" step="1" value={selectedBoxQty || ""}
                    onChange={(e)=>{ const b=Number(e.target.value||0); setSelectedBoxQty(b); setSelectedQty(b*Number(selectedArticle.transportno_pakovanje||0)); }}
                    style={{fontSize:24,fontWeight:1000,textAlign:"center",borderColor:"#ef7d00"}} />
                  <small style={{fontWeight:900,color:"#ef7d00"}}>{qtyLabel(Number(selectedQty))} {selectedArticle.jm} = {kutijeLabel(Number(selectedQty),selectedArticle.transportno_pakovanje)}</small>
                </div>
              )}
              <div className="row">
                <button className="btn btnGhost grow" onClick={() => setSelectedArticle(null)}>Odustani</button>
                <button className="btn grow" style={{ background: "#ef7d00", color: "white" }} onClick={addSelected}>DODAJ</button>
              </div>
            </div>
          </div>
        )}

        {user.role === "ADMIN" && tab === "ulaz" && (
          <section className="banner">
            <h2 style={{ fontSize: 28, color: "#1c2f82" }}>ULAZ ROBE — SLIKA KALKULACIJE</h2>

            <div
              style={{
                marginTop: 14,
                border: "2px dashed #bfc9dc",
                borderRadius: 20,
                padding: 22,
                background: "#f8faff",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: 52 }}>📷</div>
              <div style={{ fontWeight: 1000, fontSize: 20, color: "#1c2f82" }}>
                SLIKANJE / UBACIVANJE KALKULACIJE
              </div>
              <p className="notice" style={{ fontSize: 14 }}>
                Na računaru možeš odjednom izabrati više slika iste kalkulacije (Ctrl/Shift). Na telefonu dodaj prvu stranu, pa preko + dodaj sledeće.
              </p>

              <div style={{ marginTop: 14 }}>
                <div
                  style={{
                    display: "flex",
                    gap: 12,
                    justifyContent: "center",
                    flexWrap: "wrap",
                    alignItems: "center",
                  }}
                >
                  <label
                    className="btn"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: "#1c2f82",
                      color: "white",
                      minHeight: 56,
                      padding: "0 20px",
                      cursor: "pointer",
                      fontSize: 16,
                      fontWeight: 1000,
                    }}
                  >
                    🖼 IZABERI VIŠE SLIKA
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      style={{ display: "none" }}
                      onChange={(e) => {
                        const files = e.currentTarget.files;
                        addScanFiles(files);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>

                  <label
                    className="btn"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: "#ef7d00",
                      color: "white",
                      minHeight: 56,
                      padding: "0 20px",
                      cursor: "pointer",
                      fontSize: 16,
                      fontWeight: 1000,
                    }}
                  >
                    📷 SLIKAJ JEDNU STRANU
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      style={{ display: "none" }}
                      onChange={(e) => {
                        addScanFile(e.currentTarget.files?.[0]);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>
                </div>

                <div style={{ color: "#65708a", fontSize: 14, marginTop: 10 }}>
                  <b>Računar:</b> klikni „IZABERI VIŠE SLIKA“, drži Ctrl i označi sve strane iste kalkulacije.
                  <br />
                  <b>Telefon:</b> možeš izabrati više slika iz galerije ili slikati jednu po jednu.
                </div>
              </div>

              {scanFiles.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ fontWeight: 1000, color: "#1c2f82", fontSize: 20 }}>
                    IZABRANO: {scanFiles.length} {scanFiles.length === 1 ? "STRANA" : "STRANE"}
                  </div>
                  <div style={{ color: "#65708a", fontSize: 14, marginTop: 5 }}>
                    Sve strane će biti spojene u jednu kalkulaciju. Ako pogrešiš sliku, klikni <b>↻ PROMENI</b> na toj strani. Možeš dodati još preko narandžastog <b>+</b>.
                  </div>

                  <div
                    style={{
                      marginTop: 10,
                      padding: 10,
                      borderRadius: 12,
                      background: "#ffffff",
                      border: "1px solid #dbe2ef",
                      textAlign: "left",
                      fontSize: 13,
                      color: "#334155",
                    }}
                  >
                    {scanFiles.map((f, i) => (
                      <div key={`${f.name}-${f.lastModified}-${i}`}>
                        <b>{i + 1}.</b> {f.name}
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))",
                      gap: 14,
                      marginTop: 14,
                    }}
                  >
                    {scanFiles.map((file, index) => (
                      <CalculationPageCard
                        key={`${file.name}-${file.lastModified}-${index}`}
                        file={file}
                        index={index}
                        canAddMore={index === scanFiles.length - 1 && scanFiles.length < 8}
                        onAdd={addScanFile}
                        onRemove={() => removeScanFile(index)}
                        onReplace={(file) => replaceScanFile(index, file)}
                      />
                    ))}
                  </div>

                  {scanFiles.length >= 8 && (
                    <div style={{ marginTop: 10, fontWeight: 900, color: "#9a3412" }}>
                      Dostignut je maksimum od 8 strana.
                    </div>
                  )}

                  <div
                    style={{
                      display: "flex",
                      gap: 10,
                      justifyContent: "center",
                      flexWrap: "wrap",
                      marginTop: 16,
                    }}
                  >
                    <button
                      type="button"
                      className="btn btnGhost"
                      onClick={clearCalculationPhotos}
                      disabled={scanBusy}
                    >
                      OBRIŠI SVE STRANE
                    </button>
                    <button
                      type="button"
                      className="btn"
                      style={{
                        background: "#ef7d00",
                        color: "white",
                        minHeight: 54,
                        padding: "0 24px",
                        fontSize: 16,
                      }}
                      onClick={scanCalculation}
                      disabled={scanBusy}
                    >
                      {scanBusy ? "AI ČITA…" : `OBRADI SVE (${scanFiles.length}) KAO JEDNU KALKULACIJU`}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <section
              style={{
                marginTop: 10,
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                background: "white",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  padding: "8px 12px",
                  background: "#fafafa",
                  borderBottom: "1px solid #eef2f7",
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 900, color: "#64748b", textTransform: "uppercase", letterSpacing: ".04em" }}>
                  Prethodni ulazi
                </div>
                <div style={{ fontSize: 20, fontWeight: 900, color: "#94a3b8" }}>{inboundDocs.length}</div>
              </div>

              {inboundDocs.length === 0 ? (
                <div style={{ padding: 20, color: "#64748b", textAlign: "center" }}>Nema prethodnih ulaza.</div>
              ) : (
                <div style={{ display: "grid" }}>
                  {inboundDocs.map((doc) => {
                    const lines = Array.isArray(doc.lines) ? doc.lines : [];
                    const totalQty = lines.reduce((sum, x) => sum + Number(x.qty || 0), 0);
                    const totalValue = lines.reduce((sum, x) => sum + Number(x.qty || 0) * Number(x.price || 0), 0);
                    const opened = openInboundId === doc.id;
                    return (
                      <div key={doc.id} style={{ borderBottom: "1px solid #eef2f7" }}>
                        <button
                          type="button"
                          onClick={() => setOpenInboundId(opened ? null : doc.id)}
                          style={{
                            width: "100%",
                            display: "grid",
                            gridTemplateColumns: "minmax(0,1.5fr) minmax(0,1fr) auto",
                            gap: 12,
                            alignItems: "center",
                            padding: "9px 12px",
                            border: 0,
                            background: opened ? "#eef2ff" : "white",
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 1000, color: "#0f172a" }}>{doc.supplier || "Dobavljač nije upisan"}</div>
                            <div style={{ fontSize: 12, color: "#64748b", marginTop: 3 }}>
                              Dokument: <b>{doc.document_no || "bez broja"}</b>
                            </div>
                          </div>
                          <div style={{ fontSize: 13, color: "#334155" }}>
                            <div><b>{new Date(doc.created_at).toLocaleString("sr-RS")}</b></div>
                            <div>{lines.length} stavki · {qtyLabel(totalQty)} kom</div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontWeight: 1000, color: "#1c2f82" }}>{money(totalValue)}</div>
                            <div style={{ marginTop: 4, fontWeight: 1000, color: "#64748b" }}>{opened ? "▲ ZATVORI" : "▼ OTVORI"}</div>
                          </div>
                        </button>

                        {opened && (
                          <div style={{ padding: "0 12px 10px", background: "#fbfdff" }}>
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: "10px 0" }}>
                              {editingInboundId === doc.id ? (
                                <>
                                  <button type="button" className="btnGhost" disabled={savingInboundCorrection} onClick={() => { setEditingInboundId(null); setEditingInboundLines([]); setMsg("Ispravka je otkazana."); }}>OTKAŽI</button>
                                  <button type="button" className="btn" disabled={savingInboundCorrection} onClick={() => saveInboundCorrection(doc.id)}>{savingInboundCorrection ? "ČUVAM..." : "SAČUVAJ ISPRAVKU"}</button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => beginInboundCorrection(doc)}
                                  style={{ border: "2px solid #f59e0b", background: "#fff7ed", color: "#9a3412", borderRadius: 10, padding: "8px 12px", fontWeight: 1000, cursor: "pointer" }}
                                >
                                  🔒 ISPRAVI KALKULACIJU
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={deletingInboundId === doc.id || savingInboundCorrection}
                                onClick={() => deleteInboundCalculation(doc)}
                                style={{ border: "2px solid #dc2626", background: "#fef2f2", color: "#b91c1c", borderRadius: 10, padding: "8px 12px", fontWeight: 1000, cursor: (deletingInboundId === doc.id || savingInboundCorrection) ? "wait" : "pointer" }}
                              >
                                {deletingInboundId === doc.id ? "BRIŠEM..." : "🗑 OBRIŠI CELU KALKULACIJU"}
                              </button>
                            </div>
                            {editingInboundId === doc.id && (
                              <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
                                <label>Dobavljač<input className="search" value={editingInboundHeader.supplier} onChange={(e) => setEditingInboundHeader(h => ({ ...h, supplier: e.target.value }))} /></label>
                                <label>Broj dokumenta<input className="search" value={editingInboundHeader.document_no} onChange={(e) => setEditingInboundHeader(h => ({ ...h, document_no: e.target.value }))} /></label>
                                <label>Datum kalkulacije<input className="search" type="date" value={editingInboundHeader.date} onChange={(e) => setEditingInboundHeader(h => ({ ...h, date: e.target.value }))} /></label>
                              </div>
                            )}
                            <div style={{ overflowX: "auto", border: "1px solid #e5e7eb", borderRadius: 12, background: "white" }}>
                              <table className="table" style={{ minWidth: 720 }}>
                                <thead>
                                  <tr>
                                    <th>Šifra</th><th>Artikal</th><th>Barkod</th><th>JM</th><th className="right">Količina</th><th className="right">Cena</th><th className="right">Vrednost</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {(editingInboundId === doc.id ? editingInboundLines : lines).map((line) => (
                                    <tr key={line.id}>
                                      <td>
                                        {editingInboundId === doc.id ? (
                                          <input
                                            className="search"
                                            value={String(line.sifra ?? "")}
                                            onChange={(e) => patchInboundLine(line.id, "sifra", e.target.value)}
                                            style={{ width: 105, padding: "5px 8px", fontWeight: 900 }}
                                            placeholder="Nova šifra"
                                          />
                                        ) : line.sifra}
                                      </td>
                                      <td><b>{line.naziv}</b></td>
                                      <td>{line.barkod || "—"}</td>
                                      <td>{line.jm}</td>
                                      <td className="right">
                                        {editingInboundId === doc.id ? (
                                          <input className="search" inputMode="decimal" value={String(line.qty ?? "")} onChange={(e) => patchInboundLine(line.id, "qty", Number(e.target.value.replace(",", ".")))} style={{ width: 110, textAlign: "right", padding: "5px 8px", fontWeight: 900 }} />
                                        ) : qtyLabel(Number(line.qty || 0))}
                                      </td>
                                      <td className="right">
                                        {editingInboundId === doc.id ? (
                                          <input className="search" inputMode="decimal" value={String(line.price ?? "")} onChange={(e) => patchInboundLine(line.id, "price", Number(e.target.value.replace(",", ".")))} style={{ width: 125, textAlign: "right", padding: "5px 8px", fontWeight: 900 }} />
                                        ) : money(Number(line.price || 0))}
                                      </td>
                                      <td className="right"><b>{money(Number(line.qty || 0) * Number(line.price || 0))}</b></td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            {editingInboundId === doc.id && (
                              <div style={{ marginTop: 8, fontSize: 12, color: "#9a3412", fontWeight: 800 }}>Otključano šifrom 1234. Možeš promeniti šifru, količinu i cenu. Nova šifra može biti i nova šifra koja još ne postoji u artiklima.</div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {scanBusy && (
              <div
                style={{
                  marginTop: 14,
                  padding: 16,
                  borderRadius: 16,
                  background: "#eef2ff",
                  color: "#1c2f82",
                  fontWeight: 900,
                  textAlign: "center",
                }}
              >
                AI ČITA KALKULACIJU…
              </div>
            )}

            {scan && (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))",
                    gap: 12,
                    marginTop: 16,
                  }}
                >
                  <div className="banner" style={{ boxShadow: "none", background: "#eef2ff" }}>
                    <div style={{ fontSize: 12, fontWeight: 900, color: "#65708a" }}>BROJ DOKUMENTA</div>
                    <input
                      className="search"
                      value={scan.document_no || ""}
                      onChange={(e) => setScan({ ...scan, document_no: e.target.value })}
                      style={{ marginTop: 8, fontWeight: 900 }}
                    />
                  </div>
                  <div className="banner" style={{ boxShadow: "none", background: "#fff7ed" }}>
                    <div style={{ fontSize: 12, fontWeight: 900, color: "#8a5a21" }}>DOBAVLJAČ</div>
                    <input
                      className="search"
                      value={scan.supplier || ""}
                      onChange={(e) => setScan({ ...scan, supplier: e.target.value })}
                      style={{ marginTop: 8, fontWeight: 900 }}
                    />
                  </div>
                </div>

                <div style={{ marginTop: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                    <div style={{ fontSize: 25, fontWeight: 1000, color: "#1c2f82" }}>
                      KONTROLA STAVKI
                    </div>
                    <button
                      type="button"
                      onClick={calculationUnlocked ? lockCalculationEditing : unlockCalculationEditing}
                      style={{
                        border: calculationUnlocked ? "2px solid #15915f" : "2px solid #f59e0b",
                        background: calculationUnlocked ? "#dcfce7" : "#fff7ed",
                        color: calculationUnlocked ? "#166534" : "#9a3412",
                        borderRadius: 12,
                        padding: "10px 14px",
                        fontWeight: 1000,
                        cursor: "pointer",
                      }}
                    >
                      {calculationUnlocked ? "🔓 OTKLJUČANO — ZAKLJUČAJ" : "🔒 OTKLJUČAJ KOLIČINU / CENU"}
                    </button>
                  </div>
                  <div style={{
                    marginBottom: 12,
                    padding: "8px 10px",
                    borderRadius: 10,
                    background: calculationUnlocked ? "#ecfdf5" : "#f8fafc",
                    color: calculationUnlocked ? "#166534" : "#64748b",
                    fontSize: 12,
                    fontWeight: 800,
                  }}>
                    {calculationUnlocked
                      ? "Količina i maloprodajna cena mogu da se isprave."
                      : "Količina i maloprodajna cena su zaključane. Za ispravku unesi šifru."}
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))",
                      gap: 14,
                    }}
                  >
                    {(scan.items || []).map((x: any, i: number) => {
                      const exists = scanItemExists(x);
                      const key = scanItemKey(x);
                      const hasImage = !!images[key];

                      return (
                        <div
                          key={`${x.sifra}-${i}`}
                          style={{
                            border: exists ? "2px solid #dfe5ee" : "3px solid #ef7d00",
                            borderRadius: 22,
                            overflow: "hidden",
                            background: "white",
                            boxShadow: "0 8px 24px #0000000d",
                          }}
                        >
                          <div
                            style={{
                              padding: "9px 12px",
                              background: exists ? "#eef2ff" : "#fff3e5",
                              color: exists ? "#1c2f82" : "#9a4b00",
                              fontWeight: 1000,
                              textAlign: "center",
                            }}
                          >
                            {exists ? "POSTOJEĆI ARTIKAL" : "🆕 NOVI ARTIKAL — PRVI UNOS"}
                          </div>

                          <div style={{ padding: 12 }}>
                            <div
                              style={{
                                height: 145,
                                borderRadius: 16,
                                background: "#f4f6fa",
                                display: "grid",
                                placeItems: "center",
                                overflow: "hidden",
                                marginBottom: 10,
                              }}
                            >
                              {hasImage ? (
                                <img
                                  src={images[key]}
                                  alt={x.naziv || "Artikal"}
                                  style={{ width: "100%", height: "100%", objectFit: "contain" }}
                                />
                              ) : (
                                <div style={{ textAlign: "center", color: "#1c2f82" }}>
                                  <div style={{ fontSize: 48 }}>📷</div>
                                  <div style={{ fontSize: 12, fontWeight: 900 }}>
                                    {exists ? "DODAJ SLIKU" : "SLIKA NIJE OBAVEZNA"}
                                  </div>
                                </div>
                              )}
                            </div>

                            <label
                              style={{
                                display: "block",
                                background: hasImage ? "#eef2ff" : "#1c2f82",
                                color: hasImage ? "#1c2f82" : "white",
                                borderRadius: 12,
                                padding: 11,
                                textAlign: "center",
                                fontWeight: 1000,
                                cursor: "pointer",
                                marginBottom: 10,
                              }}
                            >
                              📷 {hasImage ? "PROMENI SLIKU" : "USLIKAJ ARTIKAL"}
                              <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                style={{ display: "none" }}
                                onChange={(e) => setArticleImage(key, e.target.files?.[0])}
                              />
                            </label>

                            <div className="field" style={{ margin: "8px 0" }}>
                              <label>Šifra</label>
                              <input value={x.sifra || ""} onChange={(e) => patchItem(i, "sifra", e.target.value)} />
                            </div>
                            <div className="field" style={{ margin: "8px 0" }}>
                              <label>Naziv</label>
                              <input value={x.naziv || ""} onChange={(e) => patchItem(i, "naziv", e.target.value)} />
                            </div>
                            <div className="field" style={{ margin: "8px 0" }}>
                              <label>Barkod</label>
                              <input value={x.barkod || ""} onChange={(e) => patchItem(i, "barkod", e.target.value)} />
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                              <div className="field" style={{ margin: 0 }}>
                                <label>JM</label>
                                <input value={x.jm || ""} onChange={(e) => patchItem(i, "jm", e.target.value)} />
                              </div>
                              <div className="field" style={{ margin: 0 }}>
                                <label>Količina</label>
                                <input
                                  type="number"
                                  step="0.001"
                                  value={x.kolicina}
                                  readOnly={!calculationUnlocked}
                                  onChange={(e) => calculationUnlocked && patchItem(i, "kolicina", Number(e.target.value))}
                                  style={{
                                    background: calculationUnlocked ? "white" : "#f1f5f9",
                                    color: calculationUnlocked ? "#10213a" : "#64748b",
                                    cursor: calculationUnlocked ? "text" : "not-allowed",
                                    fontWeight: 900,
                                  }}
                                />
                              </div>
                            </div>

                            <div className="field" style={{ marginBottom: 0 }}>
                              <label>Maloprodajna cena</label>
                              <input
                                type="number"
                                step="0.01"
                                value={x.maloprodajna_cena}
                                readOnly={!calculationUnlocked}
                                onChange={(e) => calculationUnlocked && patchItem(i, "maloprodajna_cena", Number(e.target.value))}
                                style={{
                                  background: calculationUnlocked ? "white" : "#f1f5f9",
                                  color: calculationUnlocked ? "#10213a" : "#64748b",
                                  cursor: calculationUnlocked ? "text" : "not-allowed",
                                  fontWeight: 900,
                                }}
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => removeScanItem(i)}
                              style={{
                                width: "100%",
                                marginTop: 10,
                                padding: "10px 12px",
                                border: "2px solid #dc2626",
                                borderRadius: 12,
                                background: "#fff1f2",
                                color: "#b91c1c",
                                fontWeight: 1000,
                                cursor: "pointer",
                              }}
                            >
                              ✕ IZBACI STAVKU
                            </button>

                            {!exists && (
                              <div
                                style={{
                                  marginTop: 10,
                                  borderRadius: 12,
                                  padding: 10,
                                  background: hasImage ? "#dcfce7" : "#eef2ff",
                                  color: hasImage ? "#166534" : "#1c2f82",
                                  fontWeight: 900,
                                  textAlign: "center",
                                }}
                              >
                                {hasImage ? "✓ SLIKA DODATA" : "SLIKU MOŽEŠ DODATI NAKNADNO"}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div
                  style={{
                    position: "sticky",
                    bottom: 10,
                    marginTop: 16,
                    padding: 16,
                    borderRadius: 18,
                    background: "#1c2f82",
                    color: "white",
                    zIndex: 20,
                  }}
                >
                  <div className="row">
                    <div className="grow">
                      <div style={{ fontWeight: 1000, fontSize: 20 }}>
                        {(scan.items || []).length} stavki za knjiženje
                      </div>
                      <div style={{ opacity: .8, fontSize: 13 }}>
                        SLIKA NIJE OBAVEZNA • BARKOD NIJE OBAVEZAN • OBA MOGU NAKNADNO.
                      </div>
                    </div>
                    <button
                      className="btn"
                      style={{
                        background: "#ef7d00",
                        color: "white",
                        minHeight: 56,
                        fontSize: 17,
                      }}
                      onClick={confirmInbound}
                      disabled={inboundBusy}
                    >
                      {inboundBusy ? "KNJIŽIM..." : "POTVRDI ULAZ ROBE"}
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {user.role === "ADMIN" && tab === "pocetno" && (
          <section className="banner">
            <h2 style={{ fontSize: 28, color: "#1c2f82" }}>📦 KONTROLA STANJA</h2>
            <p className="muted">
              Poslednji završeni popis je početna tačka. Stanje se računa: <b>POSLEDNJI POPIS + ULAZI POSLE POPISA − PROKNJIŽENI IZLAZI POSLE POPISA = TRENUTNO STANJE</b>. Ako artikal još nema popis, računa se od prvog ulaza.
              Trebovanje iz prodavnice ne menja stanje. Količina se skida tek kada magacioner potvrdi da je roba spakovana.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))", gap: 14, marginTop: 16 }}>
              {stock.map((s) => {
                const pocetno = Number(s.initial_qty || 0);
                const ulaz = Number(s.inbound_qty || 0);
                const izlaz = Number(s.outbound_qty || 0);
                const racunato = Number(s.calculated_qty ?? (pocetno + ulaz - izlaz));
                return (
                  <div key={s.article_id} style={{ border: "1px solid #dfe5ee", borderRadius: 18, padding: 14, background: "white" }}>
                    <div style={{ fontWeight: 1000, color: "#1c2f82", fontSize: 18, minHeight: 44 }}>{s.naziv}</div>
                    <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>Šifra {s.sifra} · {s.barkod || "bez barkoda"}</div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
                      <div style={{ padding: 10, borderRadius: 12, background: "#f3f4f6" }}>
                        <div style={{ fontSize: 20, fontWeight: 900, color: "#6b7280" }}>POČETNO</div>
                        <div style={{ fontSize: 22, fontWeight: 1000 }}>0 {s.jm}</div>
                      </div>
                      <div style={{ padding: 10, borderRadius: 12, background: "#ecfdf5" }}>
                        <div style={{ fontSize: 20, fontWeight: 900, color: "#047857" }}>UKUPNO UŠLO</div>
                        <div style={{ fontSize: 22, fontWeight: 1000, color: "#047857" }}>+{qtyLabel(ulaz)}</div>
                      </div>
                      <div style={{ padding: 10, borderRadius: 12, background: "#fff7ed" }}>
                        <div style={{ fontSize: 20, fontWeight: 900, color: "#c2410c" }}>TREBOVANO</div>
                        <div style={{ fontSize: 22, fontWeight: 1000, color: "#c2410c" }}>−{qtyLabel(izlaz)}</div>
                      </div>
                      <div style={{ padding: 10, borderRadius: 12, background: "#eef2ff" }}>
                        <div style={{ fontSize: 20, fontWeight: 900, color: "#1c2f82" }}>TRENUTNO</div>
                        <div style={{ fontSize: 22, fontWeight: 1000, color: "#1c2f82" }}>{qtyLabel(racunato)} {s.jm}</div>
                      </div>
                    </div>

                    <div style={{ marginTop: 10, padding: "9px 10px", borderRadius: 10, background: "#f8fafc", fontSize: 12, fontWeight: 900, color: "#475569", textAlign: "center" }}>
                      POPIS {qtyLabel(pocetno)} + ULAZ {qtyLabel(ulaz)} − IZLAZ {qtyLabel(izlaz)} = {qtyLabel(racunato)} {s.jm}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}


        {user.role === "ADMIN" && tab === "popis" && popisUnlocked && (
          <section className="banner">
            <h2 style={{ fontSize: 28, color: "#1c2f82" }}>🧾 POPIS ROBE</h2>
            <p className="muted">Unesi stvarno fizičko stanje za svaki artikal. Kada klikneš ZAVRŠI POPIS, stanje centralnog magacina se postavlja tačno na unete količine.</p>
            {stock.length === 0 ? (
              <div style={{ padding: 24, borderRadius: 16, background: "#f7f9fc", fontWeight: 900, color: "#6b7280" }}>
                Nema artikala za popis. Prvo ubaci artikle preko slike/kalkulacije.
              </div>
            ) : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))", gap: 14, marginTop: 16 }}>
                  {stock.map((s) => (
                    <div key={s.article_id} style={{ border: "1px solid #dfe5ee", borderRadius: 18, padding: 14, background: "white" }}>
                      <div style={{ height: 132, borderRadius: 14, background: "#f7f9fc", overflow: "hidden", display: "grid", placeItems: "center", marginBottom: 10 }}>
                        {(s.image_url || images[articleImageKey(s)]) ? (
                          <img src={s.image_url || images[articleImageKey(s)]} alt={s.naziv} style={{ width:"100%", height:"100%", objectFit:"contain", transform:`translate(${Number(s.image_x||0)}%, ${Number(s.image_y||0)}%) scale(${Number(s.image_zoom||1)})`, transformOrigin:"center center" }} />
                        ) : <div style={{fontSize:42}}>📦</div>}
                      </div>
                      <div style={{ fontWeight: 1000, color: "#1c2f82", fontSize: 18, minHeight: 44 }}>{s.naziv}</div>
                      <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>Šifra {s.sifra} · {s.barkod || "bez barkoda"}</div>
                      <div style={{ marginTop: 10, fontSize: 13, fontWeight: 900 }}>SISTEMSKO STANJE: {qtyLabel(Number(s.stanje))} {s.jm}</div>
                      <div style={{ marginTop: 10, fontSize: 12, fontWeight: 900, color: "#6b7280" }}>FIZIČKI POPIS ({s.jm})</div>
                      <input
                        type="number"
                        min="0"
                        step="0.001"
                        value={inventoryQty[s.article_id] ?? 0}
                        onChange={(e) => setInventoryQty({ ...inventoryQty, [s.article_id]: Number(e.target.value) })}
                        style={{ width: "100%", marginTop: 6, minHeight: 52, borderRadius: 12, border: "2px solid #dfe5ee", padding: "0 12px", fontSize: 22, fontWeight: 1000, textAlign: "center" }}
                      />
                      <div style={{ marginTop: 8, fontSize: 13, fontWeight: 900, color: Number(inventoryQty[s.article_id] ?? 0) === Number(s.stanje) ? "#16803a" : "#b45309" }}>
                        Razlika: {qtyLabel(Number(inventoryQty[s.article_id] ?? 0) - Number(s.stanje))} {s.jm}
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  className="btn"
                  onClick={finishInventoryCount}
                  disabled={savingInventory}
                  style={{ width: "100%", marginTop: 18, minHeight: 64, background: "#1c2f82", color: "white", fontSize: 20, fontWeight: 1000 }}
                >
                  {savingInventory ? "ČUVAM POPIS..." : "ZAVRŠI POPIS ROBE"}
                </button>

                <div style={{ marginTop: 24, borderTop: "2px solid #e5e7eb", paddingTop: 18 }}>
                  <h3 style={{ margin: 0, color: "#1c2f82" }}>PRETHODNI POPISI</h3>
                  <div className="muted" style={{ marginTop: 4 }}>Svaki završeni popis ostaje sačuvan. Poslednji završeni popis je početna tačka za dalje stanje.</div>
                  {inventorySessions.length === 0 ? (
                    <div style={{ marginTop: 12, padding: 14, background: "#f8fafc", borderRadius: 12, fontWeight: 800, color: "#64748b" }}>Još nema sačuvanih popisa.</div>
                  ) : inventorySessions.map((inv) => (
                    <div key={inv.id} style={{ marginTop: 10, border: "1px solid #dfe5ee", borderRadius: 12, overflow: "hidden" }}>
                      <button type="button" onClick={() => setExpandedInventoryId(expandedInventoryId === inv.id ? null : inv.id)} style={{ width:"100%", border:0, background:"#f8fafc", padding:"12px 14px", display:"flex", justifyContent:"space-between", gap:12, cursor:"pointer", textAlign:"left" }}>
                        <span><b>{new Date(inv.created_at).toLocaleString("sr-RS")}</b><div style={{fontSize:12,color:"#64748b",marginTop:2}}>{inv.counted_by} · {inv.lines.length} stavki</div></span>
                        <b>{expandedInventoryId === inv.id ? "▲" : "▼"}</b>
                      </button>
                      {expandedInventoryId === inv.id && (
                        <div style={{ padding: 12, maxHeight: 360, overflow: "auto" }}>
                          <table className="table"><thead><tr><th>Šifra</th><th>Naziv</th><th className="right">Popisano</th></tr></thead><tbody>
                            {inv.lines.map((l) => <tr key={l.article_id}><td>{l.sifra}</td><td><b>{l.naziv}</b></td><td className="right"><b>{qtyLabel(Number(l.qty))} {l.jm}</b></td></tr>)}
                          </tbody></table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {user.role === "ADMIN" && tab === "stanje" && (
          <section className="banner">
            <h2>Stanje centralnog magacina</h2>
            <div style={{ display: "flex", gap: 8, alignItems: "center", margin: "12px 0", flexWrap: "wrap" }}>
              <input type="search" aria-label="Pretraži artikle" placeholder="🔍 SEARCH — naziv, šifra ili barkod" value={stockSearch} onChange={(e) => setStockSearch(e.target.value)} style={{ flex: "1 1 220px", minWidth: 0, minHeight: 48, padding: "10px 14px", border: "2px solid #1c2f82", borderRadius: 12, fontSize: 16 }} />
              {stockSearch && <button type="button" className="btn btnGhost" onClick={() => setStockSearch("")}>✕ Očisti</button>}
              <span style={{ fontSize: 13, color: "#64748b" }}>{filteredStock.length} / {stock.length} artikala</span>
            </div>
            <div className="tableWrap">
              <table className="table">
                <thead>
                  <tr><th>Slika</th><th>Šifra</th><th>Naziv</th><th>EDIT / Istorija</th><th>Barkod</th><th className="right">Stanje</th><th className="right">Malopr. cena</th><th className="right">Vrednost</th><th>Brisanje</th></tr>
                </thead>
                <tbody>
                  {filteredStock.length === 0 && <tr><td colSpan={9} style={{textAlign:"center",padding:20}}>Nema pronađenih artikala.</td></tr>}
                  {filteredStock.map((s) => (
                    <tr key={s.article_id}>
                      <td style={{ minWidth: 145 }}>
                        <div style={{ display: "grid", gap: 6, justifyItems: "center" }}>
                          {(s.image_url || images[articleImageKey(s)]) ? (
                            <div style={{ width: 76, height: 76, borderRadius: 10, background: "#f7f9fc", overflow: "hidden", display: "grid", placeItems: "center" }}>
                              <img
                                src={s.image_url || images[articleImageKey(s)]}
                                alt={s.naziv}
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "contain",
                                  transform: `translate(${Number(s.image_x || 0)}%, ${Number(s.image_y || 0)}%) scale(${Number(s.image_zoom || 1)})`,
                                  transformOrigin: "center center",
                                }}
                              />
                            </div>
                          ) : (
                            <div style={{ width: 76, height: 76, borderRadius: 10, background: "#f7f9fc", display: "grid", placeItems: "center", fontSize: 28 }}>📷</div>
                          )}
                          {(s.image_url || images[articleImageKey(s)]) && (
                            <button
                              type="button"
                              className="btn"
                              onClick={() => openImageAdjust(s)}
                              style={{ width: "100%", background: "#1c2f82", color: "white", minHeight: 30, fontSize: 10, padding: "6px 8px" }}
                            >
                              PODESI SLIKU
                            </button>
                          )}
                          <>
                            <label
                              className="btn"
                              style={{
                                cursor: "pointer",
                                fontWeight: 1000,
                                width: "100%",
                                background: pendingArticleImages[s.article_id] ? "#14833b" : "#ef7d00",
                                color: "white",
                                minHeight: 32,
                                fontSize: 10,
                                padding: "5px 8px",
                                display: "grid",
                                placeItems: "center",
                                textAlign: "center",
                              }}
                            >
                              {pendingArticleImages[s.article_id]
                                ? "✓ NOVA SLIKA IZABRANA"
                                : (s.image_url || images[articleImageKey(s)] ? "↻ PROMENI SLIKU" : "+ DODAJ SLIKU")}
                              <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                style={{ display: "none" }}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  setPendingArticleImages((prev) => ({ ...prev, [s.article_id]: file }));
                                  setArticleImage(articleImageKey(s), file);
                                  e.currentTarget.value = "";
                                }}
                              />
                            </label>
                            {pendingArticleImages[s.article_id] && (
                              <button
                                type="button"
                                className="btn"
                                disabled={savingArticleImage === s.article_id}
                                onClick={() => saveArticleImage(s)}
                                style={{ width: "100%", background: "#ef7d00", color: "white", minHeight: 34, fontSize: 11 }}
                              >
                                {savingArticleImage === s.article_id
                                  ? "ČUVAM..."
                                  : (s.image_url || images[articleImageKey(s)] ? "SAČUVAJ NOVU SLIKU" : "SAČUVAJ SLIKU")}
                              </button>
                            )}
                          </>
                        </div>
                      </td>
                      <td>{s.sifra}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => openArticleHistory(s)}
                          style={{
                            border:0,
                            background:"transparent",
                            padding:0,
                            color:"#1c2f82",
                            fontWeight:1000,
                            cursor:"pointer",
                            textAlign:"left",
                            textDecoration:"underline"
                          }}
                          title="Otvori kompletnu istoriju artikla"
                        >
                          {s.naziv}
                        </button>
                      </td>
                      <td style={{ minWidth: 170 }}>
                        <button
                          type="button"
                          onClick={() => openArticleEdit(s)}
                          style={{ width:"100%", minHeight:44, border:0, borderRadius:10, background:"#ef7d00", color:"#fff", fontWeight:1000, fontSize:13, cursor:"pointer", padding:"8px 10px", marginBottom:7 }}
                        >
                          ✏️ EDIT
                        </button>
                        <button
                          type="button"
                          onClick={() => openArticleHistory(s)}
                          style={{
                            width:"100%",
                            minHeight:44,
                            border:0,
                            borderRadius:10,
                            background:"#1c2f82",
                            color:"#fff",
                            fontWeight:1000,
                            fontSize:12,
                            cursor:"pointer",
                            padding:"8px 10px"
                          }}
                        >
                          📋 OTVORI ISTORIJU
                        </button>
                        <button
                          type="button"
                          disabled={deletingArticleId === s.article_id}
                          onClick={() => deleteArticle(s)}
                          style={{
                            width: "100%",
                            minHeight: 40,
                            marginTop: 7,
                            border: "2px solid #dc2626",
                            borderRadius: 10,
                            background: "#dc2626",
                            color: "#fff",
                            fontWeight: 1000,
                            fontSize: 20,
                            cursor: deletingArticleId === s.article_id ? "wait" : "pointer",
                            padding: "5px 8px"
                          }}
                        >
                          {deletingArticleId === s.article_id ? "…" : "🗑"}
                        </button>
                      </td>
                      <td style={{ minWidth: 190 }}>
                        {s.barkod ? (
                          <div style={{ border: "1px solid #bbf7d0", background: "#f0fdf4", color: "#166534", borderRadius: 8, padding: "11px 9px", fontWeight: 1000 }}>
                            {s.barkod}<div style={{ fontSize: 10, marginTop: 3 }}>✓ SAČUVAN — ZAKLJUČAN</div>
                          </div>
                        ) : (
                          <>
                            <input
                              defaultValue=""
                              placeholder="Dodaj barkod naknadno"
                              id={`barcode-${s.article_id}`}
                              style={{ width: "100%", minHeight: 40, border: "1px solid #dfe5ee", borderRadius: 8, padding: "0 8px" }}
                            />
                            <button
                              type="button"
                              className="btn"
                              disabled={savingArticleMeta === s.article_id}
                              onClick={() => {
                                const el = document.getElementById(`barcode-${s.article_id}`) as HTMLInputElement | null;
                                saveArticleMeta(s.article_id, el?.value || null);
                              }}
                              style={{ marginTop: 6, width: "100%", background: "#1c2f82", color: "white", minHeight: 38, fontSize: 12 }}
                            >
                              {savingArticleMeta === s.article_id ? "ČUVAM..." : "SAČUVAJ BARKOD"}
                            </button>
                          </>
                        )}
                      </td>
                      <td className="right"><b>{qtyLabel(Number(s.stanje))} {s.jm}</b>{Number(s.transportno_pakovanje||0)>0 && <div style={{fontSize:11,color:"#ef7d00",fontWeight:1000}}>{kutijeLabel(Number(s.stanje),s.transportno_pakovanje)}</div>}</td>
                      <td className="right">{money(s.maloprodajna_cena)}</td>
                      <td className="right"><b>{money(s.vrednost)}</b></td>
                      <td style={{ minWidth: 145 }}>
                        <button
                          type="button"
                          disabled={deletingArticleId === s.article_id}
                          onClick={() => deleteArticle(s)}
                          style={{ width: "100%", minHeight: 42, border: "2px solid #dc2626", borderRadius: 10, background: "#fef2f2", color: "#b91c1c", fontWeight: 1000, cursor: deletingArticleId === s.article_id ? "wait" : "pointer", padding: "7px 9px" }}
                        >
                          {deletingArticleId === s.article_id ? "…" : "🗑"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr><td colSpan={7}><b>UKUPNA VREDNOST</b></td><td className="right"><b>{money(total)}</b></td><td></td></tr></tfoot>
              </table>
            </div>
          </section>
        )}

        {user.role === "ADMIN" && tab === "trebovanja" && !adminReq && (
          <section className="banner screenOnly">
            <div className="row">
              <div className="grow">
                <h2>Trebovanja — prijem, štampa i knjiženje</h2>
                <p className="muted">Novo trebovanje odmah stiže ovde. Štampaj spisak bez knjiženja, zatim šef magacina proverava robu u aplikaciji. Tek spakovano trebovanje može da se knjiži.</p>
              </div>
              <div style={{
                minWidth: 92, minHeight: 72, borderRadius: 18, background:"#fff3e5",
                color:"#a34d00", display:"grid", placeItems:"center", fontWeight:1000, fontSize:28
              }}>
                {incomingForAdmin.length + readyForAdmin.length}
              </div>
            </div>

            <h3 style={{marginTop:20,color:"#b45309"}}>🔔 NOVA TREBOVANJA — ZA ŠTAMPU ({incomingForAdmin.length})</h3>
            <div className="cardList" style={{marginTop:12}}>
              {incomingForAdmin.length === 0 && <p className="muted">Nema novih trebovanja za pripremu.</p>}
              {incomingForAdmin.map((r) => (
                <button key={r.id} onClick={() => openAdminRequest(r)}
                  style={{width:"100%",border:"3px solid #ef7d00",background:"#fff8eb",borderRadius:18,padding:18,textAlign:"left",cursor:"pointer",color:"inherit"}}>
                  <div style={{fontSize:12,fontWeight:1000,color:"#b45309"}}>🔔 {r.status === "NOVO" ? "NOVO TREBOVANJE" : "U PRIPREMI"} · ŠTAMPA BEZ KNJIŽENJA</div>
                  <div style={{fontSize:24,fontWeight:1000,color:"#1c2f82"}}>{r.location_name}</div>
                  <div className="muted">{r.requested_by} · {new Date(r.created_at).toLocaleString("sr-RS")} · {(r.lines||[]).length} stavki</div>
                  <div style={{marginTop:10,fontWeight:900}}>🖨 OTVORI I ŠTAMPAJ ZA MAGACIONERA →</div>
                </button>
              ))}
            </div>
            <h3 style={{marginTop:22,color:"#16803a"}}>✓ ŠEF MAGACINA POTVRDIO — ZA KNJIŽENJE ({readyForAdmin.length})</h3>
            <div className="cardList" style={{marginTop:14}}>
              {readyForAdmin.length === 0 && <p className="muted">Nema novih spakovanih trebovanja za knjiženje.</p>}
              {readyForAdmin.map((r) => (
                <button
                  key={r.id}
                  onClick={() => openAdminRequest(r)}
                  style={{
                    width:"100%", border:"3px solid #ef7d00",
                    background:"#fffaf4", borderRadius:18, padding:18,
                    textAlign:"left", cursor:"pointer", color:"inherit"
                  }}
                >
                  <div style={{fontSize:12,fontWeight:1000,color:"#ef7d00"}}>🔔 SPAKOVANO · ČEKA KNJIŽENJE</div>
                  <div style={{fontSize:24,fontWeight:1000,color:"#1c2f82"}}>{r.location_name}</div>
                  <div style={{marginTop:5,color:"#6b7280"}}>
                    {r.requested_by} · {new Date(r.created_at).toLocaleString("sr-RS")} · {(r.lines||[]).length} stavki
                  </div>
                  <div style={{marginTop:10,fontWeight:900,color:"#1c2f82"}}>OTVORI ZA KNJIŽENJE →</div>
                </button>
              ))}
            </div>

            {tsPendingRequests.length > 0 && (
              <>
                <h3 style={{marginTop:22,color:"#1c2f82"}}>↔ TS MARKET — ČEKA POTVRDU ({tsPendingRequests.length})</h3>
                <div className="cardList" style={{marginTop:12}}>
                  {tsPendingRequests.map((r) => (
                    <button key={r.id} onClick={() => openAdminRequest(r)} style={{width:"100%",border:"2px solid #1c2f82",background:"#eef3ff",borderRadius:16,padding:16,textAlign:"left",cursor:"pointer",color:"inherit"}}>
                      <div style={{fontSize:12,fontWeight:1000,color:"#1c2f82"}}>POSLATO TS MARKETU · ČEKA ACKNOWLEDGEMENT</div>
                      <div style={{fontSize:22,fontWeight:1000,color:"#1c2f82"}}>{r.location_name}</div>
                      <div className="muted">{r.requested_by} · {new Date(r.created_at).toLocaleString("sr-RS")} · {(r.lines||[]).length} stavki</div>
                    </button>
                  ))}
                </div>
              </>
            )}

            {bookedRequests.length > 0 && (
              <details style={{marginTop:18}}>
                <summary style={{
                  cursor:"pointer",
                  color:"#6b7280",
                  fontSize:12,
                  fontWeight:900,
                  userSelect:"none"
                }}>
                  Završena trebovanja ({bookedRequests.length})
                </summary>
                <div style={{display:"grid", gap:6, marginTop:8}}>
                  {bookedRequests.slice(0, 30).map((r) => (
                    <button
                      key={r.id}
                      onClick={() => openAdminRequest(r)}
                      style={{
                        width:"100%",
                        border:"1px solid #d1d5db",
                        background:"#f3f4f6",
                        borderRadius:9,
                        padding:"8px 10px",
                        textAlign:"left",
                        cursor:"pointer",
                        color:"#6b7280",
                        fontSize:12
                      }}
                    >
                      <b style={{color:"#4b5563"}}>{r.location_name}</b>
                      {" · "}
                      {new Date(r.created_at).toLocaleString("sr-RS")}
                      {" · "}
                      <span style={{fontWeight:900}}>ZAVRŠENO</span>
                    </button>
                  ))}
                </div>
              </details>
            )}

            {archivedRequests.length > 0 && (
              <details style={{marginTop:10}}>
                <summary style={{cursor:"pointer",color:"#6b7280",fontSize:12,fontWeight:900,userSelect:"none"}}>
                  🗄 Arhivirana trebovanja ({archivedRequests.length})
                </summary>
                <div style={{display:"grid", gap:6, marginTop:8}}>
                  {archivedRequests.slice(0, 50).map((r) => (
                    <button key={r.id} onClick={() => openAdminRequest(r)} style={{width:"100%",border:"1px solid #d1d5db",background:"#f9fafb",borderRadius:9,padding:"8px 10px",textAlign:"left",cursor:"pointer",color:"#6b7280",fontSize:12}}>
                      <b style={{color:"#4b5563"}}>{r.location_name}</b> · {new Date(r.created_at).toLocaleString("sr-RS")} · <span style={{fontWeight:900}}>ARHIVIRANO</span>
                    </button>
                  ))}
                </div>
              </details>
            )}
          </section>
        )}

        {user.role === "ADMIN" && tab === "trebovanja" && adminReq && (
          <>
            <section className="banner screenOnly" style={{border:"2px solid #1c2f82"}}>
              <div className="row">
                <div className="grow">
                  <div style={{fontSize:12,fontWeight:1000,color:"#6b7280"}}>TREBOVANJE</div>
                  <h2 style={{fontSize:30,color:"#1c2f82"}}>{adminReq.location_name}</h2>
                  <div className="muted">Trebuje: <b>{adminReq.requested_by}</b></div>
                  <div className="muted">{new Date(adminReq.created_at).toLocaleString("sr-RS")} · Status: <b>{adminReq.status}</b></div>
                </div>
                <button className="btn btnGhost" onClick={() => setAdminReq(null)}>← NAZAD</button>
                {adminReq.status === "POSLATO" && (
                  <button className="btn" style={{background:"#16803a",color:"white"}} onClick={() => bookAdminRequest(false)}>
                    ✓ PROKNJIŽI
                  </button>
                )}
                <button className="btn" style={{background:"#ef7d00",color:"white"}} onClick={printAdminRequest}>
                  🖨 ŠTAMPAJ ZA MAGACIONERA / PDF
                </button>
                {adminReq.status === "PRIMLJENO" && (
                  <button className="btn" style={{background:"#4b5563",color:"white"}} onClick={archiveAdminRequest}>
                    🗄 ARHIVIRAJ TREBOVANJE
                  </button>
                )}
              </div>

              <div className="tableWrap" style={{marginTop:16}}>
                <table className="table">
                  <thead><tr><th>Šifra</th><th>Artikal</th><th className="right">Traženo / spakovano</th><th>JM</th></tr></thead>
                  <tbody>
                    {(adminReq.lines||[]).map((l:any) => (
                      <tr key={l.article_id}>
                        <td>{l.sifra}</td><td><b>{l.naziv}</b></td><td className="right">{qtyLabel(Number(l.qty))}{Number(l.transportno_pakovanje||0)>0 ? ` · ${kutijeLabel(Number(l.qty),l.transportno_pakovanje)}` : ""}</td><td>{l.jm}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="printOnly">
              <div style={{textAlign:"center",marginBottom:22}}>
                <h1 style={{margin:0}}>PILI — CENTRALNI MAGACIN</h1>
                <h2 style={{margin:"8px 0"}}>TREBOVANJE ROBE</h2>
              </div>
              <div style={{marginBottom:18}}>
                <div><b>Prodavnica:</b> {adminReq.location_name}</div>
                <div><b>Trebovao/la:</b> {adminReq.requested_by}</div>
                <div><b>Datum:</b> {new Date(adminReq.created_at).toLocaleString("sr-RS")}</div>
                <div><b>Status:</b> {adminReq.status}</div>
                <div><b>Broj trebovanja:</b> {adminReq.id}</div>
              </div>
              <table style={{width:"100%",borderCollapse:"collapse"}}>
                <thead>
                  <tr><th style={{border:"1px solid #999",padding:8,textAlign:"left"}}>Šifra</th><th style={{border:"1px solid #999",padding:8,textAlign:"left"}}>Artikal</th><th style={{border:"1px solid #999",padding:8,textAlign:"right"}}>Količina</th><th style={{border:"1px solid #999",padding:8,textAlign:"left"}}>JM</th><th style={{border:"1px solid #999",padding:8}}>Odvojeno (upiši)</th></tr>
                </thead>
                <tbody>
                  {(adminReq.lines||[]).map((l:any) => (
                    <tr key={l.article_id}>
                      <td style={{border:"1px solid #bbb",padding:8}}>{l.sifra}</td>
                      <td style={{border:"1px solid #bbb",padding:8}}>{l.naziv}</td>
                      <td style={{border:"1px solid #bbb",padding:8,textAlign:"right"}}>{qtyLabel(Number(l.qty))}{Number(l.transportno_pakovanje||0)>0 ? ` · ${kutijeLabel(Number(l.qty),l.transportno_pakovanje)}` : ""}</td>
                      <td style={{border:"1px solid #bbb",padding:8}}>{l.jm}</td>
                      <td style={{border:"1px solid #bbb",padding:8,minWidth:85}}>&nbsp;</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{marginTop:28,fontSize:12}}>Odvojio: ____________________ &nbsp;&nbsp; Proverio šef magacina: ____________________</div>
              <div style={{marginTop:12,fontSize:12}}>Ovaj papir nije knjiženje. Stanje se menja samo potvrdom u aplikaciji.</div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
