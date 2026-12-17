import { useState, useEffect, useRef, useCallback } from "react";
import { collection, onSnapshot, doc, setDoc, updateDoc, deleteDoc, query, where, writeBatch } from "firebase/firestore";
import { db } from "./firebase";

// ─── GLOBAL STYLES (FONTS & DARK MODE & MOBILE COMPACT) ──────────────────────
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

  :root {
    --bg-page: #0A0A0A;
    --bg-card: #141414;
    --text-main: #F5F0E8;
    --text-muted: #A89060;
    --text-light: #6B5B3E;
    --border: #2A2416;
    --input-bg: #0F0F0F;
    --hover-bg: #1A1608;
    --gold: #D4A017;
    --gold-light: #F0C040;
    --gold-dim: #8A6800;
    --gold-bg: rgba(212,160,23,0.08);
  }

  * {
    font-family: 'Plus Jakarta Sans', -apple-system, sans-serif !important;
    letter-spacing: -0.01em;
  }

  /* Admin dashboard engineer list: 5 boxes in one row on desktop, fewer on smaller screens */
  .eng-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 14px; margin-bottom: 24px; }
  @media (max-width: 1200px) { .eng-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (max-width: 760px)  { .eng-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 480px)  { .eng-grid { grid-template-columns: minmax(0, 1fr); } }

  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: #0A0A0A; }
  ::-webkit-scrollbar-thumb { background: #2A2416; border-radius: 4px; }
  ::-webkit-scrollbar-thumb:hover { background: #D4A017; }

  input:focus, select:focus, textarea:focus {
    outline: none !important;
    border-color: #D4A017 !important;
    box-shadow: 0 0 0 3px rgba(212,160,23,0.15) !important;
  }

  html, body { margin: 0; overflow-x: hidden; -webkit-text-size-adjust: 100%; background: #0A0A0A; }
  * { -webkit-tap-highlight-color: transparent; }
  button { touch-action: manipulation; }
  img, svg { max-width: 100%; }

  .bottom-nav { display: none; }

  /* ───────── Tablet & phone (≤ 768px): bottom tab bar, tighter chrome ───────── */
  @media (max-width: 768px) {
    .bottom-nav {
      display: flex; position: fixed; left: 0; right: 0; bottom: 0; z-index: 150; gap: 2px;
      background: rgba(10,10,10,0.97); backdrop-filter: blur(10px); border-top: 1px solid #2A2416;
      padding: 6px 6px calc(6px + env(safe-area-inset-bottom));
    }
    .bn-item { flex: 1; min-width: 0; background: none; border: none; color: #6B5B3E; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 6px 2px; border-radius: 10px; cursor: pointer; }
    .bn-item.active { color: #D4A017; background: rgba(212,160,23,0.12); }
    .bn-ico { position: relative; font-size: 20px; line-height: 1; }
    .bn-badge { position: absolute; top: -7px; right: -14px; background: #EF4444; color: #fff; border-radius: 9px; min-width: 16px; height: 16px; font-size: 10px; font-weight: 800; display: flex; align-items: center; justify-content: center; padding: 0 4px; box-sizing: border-box; }
    .bn-lbl { font-size: 10.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
    .app-content { padding: 14px 12px calc(88px + env(safe-area-inset-bottom)) !important; }
    .top-bar { padding: 0 12px !important; }
    .top-bar-inner { gap: 8px !important; }
    .title-bar { padding: 0 12px !important; }
    .toast-wrap { left: 12px !important; right: 12px !important; bottom: calc(80px + env(safe-area-inset-bottom)) !important; max-width: none !important; }
    .notif-panel { width: 100% !important; max-width: 100vw !important; border-radius: 0 0 16px 16px !important; top: 56px !important; }
  }

  /* ───────── Phone (≤ 640px) ───────── */
  @media (max-width: 640px) {
    h2 { font-size: 19px !important; }
    input, select, textarea { font-size: 16px !important; }
    .card { padding: 16px !important; }
    .chart-box { padding: 12px !important; }
    .btn { min-height: 40px; justify-content: center; }

    /* forms & stat blocks */
    .form-grid { grid-template-columns: 1fr !important; }
    .stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 10px !important; }
    .summary-row { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 10px !important; }
    .summary-row > div:last-child { grid-column: 1 / -1; }
    .summary-row > div > div:nth-child(2) { font-size: 18px !important; }

    /* header actions + filters: full width, thumb friendly */
    .head-actions { width: 100%; }
    .head-actions > div { width: 100%; }
    .head-actions .btn { flex: 1 1 calc(50% - 5px); }
    .filter-bar { gap: 8px !important; }
    .filter-bar > select { flex: 1 1 calc(50% - 8px); width: auto !important; min-width: 0; }
    .filter-bar > div { flex: 1 1 100%; width: 100% !important; }
    .drf { width: 100%; gap: 8px !important; }
    .drf > select, .drf > input { flex: 1 1 calc(50% - 8px) !important; width: auto !important; min-width: 0; }
    .drf > select:first-child { flex-basis: 100% !important; }
    .drf > span { display: none; }
    .db-search { max-width: 100% !important; width: 100%; }

    /* list rows become stacked cards */
    .item-row { flex-wrap: wrap; align-items: flex-start !important; gap: 10px !important; }
    .item-row > div:nth-child(2):not(.item-ico) { flex: 1 1 calc(100% - 56px) !important; min-width: 0; }
    /* Expenses list (has a tick-box first, so the text block is not the 2nd child) */
    .item-row > .item-ico { flex: 0 0 40px !important; width: 40px !important; }
    .item-row > .item-main { flex: 1 1 140px !important; min-width: 0; overflow-wrap: anywhere; }
    .item-row > input[type="checkbox"] { margin-top: 10px; }
    .item-side { width: 100%; text-align: left !important; }
    .item-actions { justify-content: flex-start !important; flex-wrap: wrap !important; gap: 8px !important; }
    .item-actions .btn { flex: 1 1 auto; }

    /* modals become bottom sheets */
    div.modal-overlay { align-items: flex-end !important; padding: 0 !important; }
    div.modal-overlay > * {
      max-width: 100% !important; width: 100% !important; margin: 0 !important;
      border-radius: 18px 18px 0 0 !important; max-height: 92vh !important; overflow-y: auto !important;
      padding-bottom: calc(20px + env(safe-area-inset-bottom)) !important;
    }
    div.modal-overlay button:not(.btn) { min-width: 36px; min-height: 36px; }
    .bill-frame { height: 60vh !important; }
  }
`;

// ─── INITIAL DATA ──────────────────────────────────────────────────────────────
const DEFAULT_USERS = [
  { id: "admin", name: "Admin", role: "admin", password: "admin123", avatar: "A" },
  { id: "eng1", name: "Shubham", role: "engineer", password: "eng123", avatar: "AM", department: "South" },
  { id: "eng2", name: "Sunil", role: "engineer", password: "eng456", avatar: "PN", department: "North" },
  { id: "eng3", name: "Krishan", role: "engineer", password: "eng789", avatar: "RD", department: "north" },
];

const CATEGORIES = [
  { id: "travel", label: "Travel", icon: "✈️", color: "#D4A017" },
  { id: "accommodation", label: "Accommodation", icon: "🏨", color: "#8B5CF6" },
  { id: "local_purchase", label: "Local Purchase", icon: "🛒", color: "#F59E0B" },
  { id: "other", label: "Other", icon: "📦", color: "#10B981" },
];

const STATUS_CONFIG = {
  pending: { label: "Pending", color: "#F59E0B", bg: "#FEF3C7" },
  approved: { label: "Approved", color: "#10B981", bg: "#D1FAE5" },
  rejected: { label: "Rejected", color: "#EF4444", bg: "#FEE2E2" },
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const fmt = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 });
const today = () => new Date().toISOString().split("T")[0];
const uid = () => Math.random().toString(36).slice(2, 10);
const monthOf = (d) => d?.slice(0, 7);
const initials = (name) => name ? name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0,2) : "?";

// ── Financial year (India): 1 April → 31 March. A FY is identified by its START year (2025 = FY 2025-26).
const fyOf = (d) => { if (!d) return null; const y = +d.slice(0, 4), m = +d.slice(5, 7); return m >= 4 ? y : y - 1; };
const fyLabel = (y) => `FY ${y}-${String((y + 1) % 100).padStart(2, "0")}`;
const fyStart = (y) => `${y}-04-01`;
const fyEnd = (y) => `${y + 1}-03-31`;
const currentFY = () => fyOf(today());
const newDateFilter = () => ({ mode: "all", month: monthOf(today()), from: today(), to: today(), fy: currentFY(), fyTo: currentFY() });
// Sorted (newest first) list of FY start-years that appear in a list of "YYYY-MM" months or "YYYY-MM-DD" dates.
const fyListFrom = (items, extra = []) => {
  const ys = [currentFY(), ...extra.filter(v => v != null), ...items.filter(Boolean).map(v => fyOf(String(v).length === 7 ? v + "-01" : v))].filter(v => v != null);
  const lo = Math.min(...ys), hi = Math.max(...ys);
  return Array.from({ length: hi - lo + 1 }, (_, i) => hi - i);   // every FY from newest to oldest, no gaps
};

// Where funds can be transferred from (shared by "Received Fund" form and request approval).
const FUND_SOURCES = ["Mubashir", "Boban"];

// A fund counts toward an engineer's ledger and the admin's "Distributed" only when it is approved
// AND, for money an engineer recorded as received directly, once the admin has verified it.
const fundCounts = (r) => r.status === "approved" && (r.source !== "direct" || !!r.verified);

// Status as the admin sees it: a direct fund waiting for verification is "pending" until verified.
const effStatus = (r) => (r.source === "direct" && r.status === "approved" && !r.verified ? "pending" : r.status);

function inRange(date, f) {
  if (!date) return false;
  if (f.mode === "all") return true;
  if (f.mode === "month") return monthOf(date) === f.month;
  if (f.mode === "custom") return date >= f.from && date <= f.to;
  if (f.mode === "fy") {
    const a = f.fy ?? currentFY();
    const b = Math.max(a, f.fyTo ?? a);
    return date >= fyStart(a) && date <= fyEnd(b);
  }
  return true;
}

// Human-readable label for a date-range filter, used in section headers.
function rangeLabel(f) {
  if (!f || f.mode === "all") return "All time";
  if (f.mode === "month" && f.month) return new Date(f.month + "-01").toLocaleString("en-IN", { month: "long", year: "numeric" });
  if (f.mode === "custom") {
    const d = (s) => s ? new Date(s).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
    return `${d(f.from)} → ${d(f.to)}`;
  }
  if (f.mode === "fy") {
    const a = f.fy ?? currentFY();
    const b = Math.max(a, f.fyTo ?? a);
    return a === b ? `${fyLabel(a)} (Apr ${a} – Mar ${a + 1})` : `${fyLabel(a)} → ${fyLabel(b)}`;
  }
  return "All time";
}

// Word used in labels for the filtered window: "Month" for a month filter, "Period" for a custom range.
const periodWord = (f) => (f?.mode === "month" ? "Month" : (f?.mode === "fy" && (f.fyTo ?? f.fy) === f.fy ? "FY" : "Period"));

// True when the filter has a clear "start" so earlier balances can be carried over (a month, or a financial year).
const hasCarryOver = (f) => (f?.mode === "month" && !!f.month) || f?.mode === "fy";

// Cumulative (approved funds − approved bills) of everything BEFORE the selected month.
function carryOverBefore(requests, expenses, engineerId, f) {
  let before;
  if (f?.mode === "month" && f.month) before = (d) => !!d && monthOf(d) < f.month;
  else if (f?.mode === "fy") { const s = fyStart(f.fy ?? currentFY()); before = (d) => !!d && d < s; }
  else return 0;
  const funds = requests
    .filter(r => r.engineerId === engineerId && fundCounts(r) && before(r.date))
    .reduce((sum, r) => sum + r.amount, 0);
  const bills = expenses
    .filter(e => e.engineerId === engineerId && e.status === "approved" && before(e.date))
    .reduce((sum, e) => sum + e.amount, 0);
  return funds - bills;
}

function fileToBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

const compressImage = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 800;
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.7));
      };
    };
    reader.onerror = (error) => reject(error);
  });
};

// ─── BILL DOWNLOAD (named file + reason/customer stamp, bottom-right, auto black/white) ──────────────────────
const safeFilePart = (s) =>
  String(s ?? "").trim().replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, "_");

const loadExternalScript = (src, globalName) =>
  new Promise((resolve, reject) => {
    if (window[globalName]) return resolve(window[globalName]);
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => resolve(window[globalName]);
    s.onerror = () => reject(new Error("Failed to load " + src));
    document.head.appendChild(s);
  });

// Cut text so it fits in maxWidth (canvas context must already have its font set)
const fitCanvasText = (ctx, text, maxWidth) => {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + "…").width > maxWidth) t = t.slice(0, -1);
  return t + "…";
};

// Average brightness (0-255) of an RGBA pixel block; used to choose black or white text
const averageBrightness = (data) => {
  let sum = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 10) { sum += 255; n++; continue; } // transparent → shows as white
    sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    n++;
  }
  return n ? sum / n : 255;
};

// Brightness (0-255) of a region of an image, given as fractions (0-1) of its width/height.
// Returns 255 (light) if it cannot be measured.
const imageRegionBrightness = (dataUrl, fx0, fy0, fx1, fy1) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        const sc = Math.min(1, 600 / img.naturalWidth);
        c.width = Math.max(1, Math.round(img.naturalWidth * sc));
        c.height = Math.max(1, Math.round(img.naturalHeight * sc));
        const cx = c.getContext("2d", { willReadFrequently: true });
        cx.drawImage(img, 0, 0, c.width, c.height);
        const x = Math.max(0, Math.floor(fx0 * c.width)), y = Math.max(0, Math.floor(fy0 * c.height));
        const w = Math.max(1, Math.min(c.width - x, Math.ceil((fx1 - fx0) * c.width)));
        const h = Math.max(1, Math.min(c.height - y, Math.ceil((fy1 - fy0) * c.height)));
        resolve(averageBrightness(cx.getImageData(x, y, w, h).data));
      } catch (e) { resolve(255); }
    };
    img.onerror = () => resolve(255);
    img.src = dataUrl;
  });

// Stamp "description, customer" in the bottom-RIGHT corner of an image bill.
// Text turns white on dark areas and black on light areas (checked where the text is placed).
const stampImageBill = (dataUrl, lines) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      const fontSize = Math.max(9, Math.round(canvas.width * 0.016)); // small text
      const pad = Math.round(fontSize * 0.6);
      ctx.font = `${fontSize}px Arial, sans-serif`;
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "right";
      const text = fitCanvasText(ctx, lines.join(", "), canvas.width - pad * 2);

      // Look at the pixels under the text to pick a readable colour
      let textColor = "#111";
      try {
        const tw = Math.ceil(ctx.measureText(text).width);
        const rx = Math.max(0, canvas.width - pad - tw - 4);
        const ry = Math.max(0, canvas.height - pad - fontSize - 2);
        const rw = Math.min(canvas.width - rx, tw + 8);
        const rh = Math.min(canvas.height - ry, fontSize + pad + 2);
        const px = ctx.getImageData(rx, ry, rw, rh).data;
        textColor = averageBrightness(px) < 140 ? "#fff" : "#111";
      } catch (e) { /* keep dark text */ }

      ctx.fillStyle = textColor;
      ctx.fillText(text, canvas.width - pad, canvas.height - pad);

      const png = dataUrl.startsWith("data:image/png");
      resolve({ url: canvas.toDataURL(png ? "image/png" : "image/jpeg", 0.92), ext: png ? "png" : "jpg" });
    };
    img.onerror = reject;
    img.src = dataUrl;
  });

// Brightness (0-255) of the bottom-right area of every PDF page, measured by rendering the page with pdf.js.
// Returns an array of numbers (one per page); a page we cannot measure gets 255 (= treated as light → dark text).
const measurePdfCornerBrightness = async (bytes, regions) => {
  const out = regions.map(() => 255);
  try {
    const pdfjs = await loadExternalScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", "pdfjsLib");
    pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
    for (let i = 0; i < regions.length && i < doc.numPages; i++) {
      try {
        const page = await doc.getPage(i + 1);
        if (page.rotate) continue; // rotated pages: keep default
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(1.5, 600 / base.width);
        const vp = page.getViewport({ scale });
        const c = document.createElement("canvas");
        c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
        const cx = c.getContext("2d", { willReadFrequently: true });
        cx.fillStyle = "#fff"; cx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: cx, viewport: vp }).promise;
        const r = regions[i]; // in PDF points, origin bottom-left
        const x = Math.max(0, Math.floor(r.x * scale));
        const y = Math.max(0, Math.floor((base.height - (r.y + r.h)) * scale));
        const w = Math.max(1, Math.min(c.width - x, Math.ceil(r.w * scale)));
        const h = Math.max(1, Math.min(c.height - y, Math.ceil(r.h * scale)));
        out[i] = averageBrightness(cx.getImageData(x, y, w, h).data);
      } catch (e) { /* keep default for this page */ }
    }
  } catch (e) { console.warn("Could not measure PDF background:", e); }
  return out;
};

// Stamp "description, customer" in the bottom-RIGHT corner of every page of a PDF bill
// (white text on dark areas, black text on light areas)
const stampPdfBill = async (dataUrl, lines) => {
  const { PDFDocument, StandardFonts, rgb } = await loadExternalScript(
    "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js", "PDFLib");
  const bin = atob(dataUrl.split(",")[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const clean = (t) => t.replace(/₹/g, "Rs.").replace(/[^\x20-\x7E\xA0-\xFF]/g, "?"); // Helvetica = Latin only
  const size = 5.5;
  const pad = 4;

  // Work out each page's text and where it will sit, then check the background there
  const pages = pdfDoc.getPages();
  const placed = pages.map(page => {
    const { width } = page.getSize();
    let t = clean(lines.join(", "));
    while (t.length > 1 && font.widthOfTextAtSize(t, size) > width - pad * 2) t = t.slice(0, -1);
    const tw = font.widthOfTextAtSize(t, size);
    return { t, tw, x: width - pad - tw, y: pad };
  });
  const brightness = await measurePdfCornerBrightness(
    bytes,
    placed.map(p => ({ x: p.x - 2, y: p.y - 1, w: p.tw + 4, h: size + 3 }))
  );

  pages.forEach((page, i) => {
    const { t, x, y } = placed[i];
    const color = brightness[i] < 140 ? rgb(1, 1, 1) : rgb(0.07, 0.07, 0.07);
    page.drawText(t, { x, y, size, font, color });
  });

  const out = await pdfDoc.save();
  let s = "";
  for (let i = 0; i < out.length; i += 0x8000) s += String.fromCharCode.apply(null, out.subarray(i, i + 0x8000));
  return { url: "data:application/pdf;base64," + btoa(s), ext: "pdf" };
};

// Builds the stamped bill file for one attachment: { url (data URL), ext, baseName } or null.
async function prepareBill(exp, idx = 0) {
  // Support both legacy single attachment and new multi-attachment array
  const attachList = exp.attachments || (exp.attachment ? [{ data: exp.attachment, name: exp.attachName }] : []);
  const item = attachList[idx];
  if (!item || !item.data) return null;

  // File name: engineer name - expense date - customer name - amount
  const amt = Number(exp.amount || 0);
  const amtStr = Number.isInteger(amt) ? String(amt) : amt.toFixed(2);
  const baseName = [
    safeFilePart(exp.engineerName) || "Engineer",
    exp.date,
    safeFilePart(exp.customer) || "NoCustomer",
    amtStr,
  ].join("-") + (attachList.length > 1 ? `-bill${idx + 1}` : "");

  // Text written in the bottom-right corner of the bill (one line: description, customer)
  const lines = [exp.description || "—", exp.customer || "—"]; // joined as "description, customer"

  const isPdf = item.data.startsWith("data:application/pdf");
  const isImg = item.data.startsWith("data:image");
  let url = item.data;
  let ext = item.name && item.name.includes(".") ? item.name.split(".").pop() : (isPdf ? "pdf" : "jpg");

  try {
    if (isImg) ({ url, ext } = await stampImageBill(item.data, lines));
    else if (isPdf) ({ url, ext } = await stampPdfBill(item.data, lines));
  } catch (err) {
    console.error("Could not stamp bill, using original:", err);
  }
  return { url, ext, baseName };
}

async function downloadAttachment(exp, idx = 0) {
  const bill = await prepareBill(exp, idx);
  if (!bill) return;
  const a = document.createElement("a");
  a.href = bill.url;
  a.download = `${bill.baseName}.${bill.ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// The expenses the Expenses tab is showing for a given filter (shared by the list, select-all and ZIP download).
function filterExpenses(expenses, filter, isAdmin) {
  return expenses.filter(e => {
    if (!inRange(e.date, filter.dateRange || { mode: "all" })) return false;
    if (filter.status === "submitted") { if (!e.submitted) return false; }
    else if (filter.status === "unsubmitted") { if (e.submitted) return false; }
    else if (filter.status !== "all" && e.status !== filter.status) return false;
    if (isAdmin && filter.engineer && e.engineerId !== filter.engineer) return false;
    if (filter.customer && e.customer !== filter.customer) return false;
    return true;
  });
}

const expenseBillCount = (e) => e.attachments?.length || (e.attachment ? 1 : 0);

// ZIP name from the engineer + month / date range, e.g. Expenses_Arun_2026-11.zip,
// Expenses_All-Engineers_2026-11-01_to_2026-11-30.zip, Expenses_Arun_FY-2026-27.zip
function expenseZipName({ engineerName, dateRange, customer, selectedOnly }) {
  const f = dateRange || { mode: "all" };
  let period = "All-Time";
  if (f.mode === "month" && f.month) period = f.month;
  else if (f.mode === "custom") period = `${f.from || "start"}_to_${f.to || "end"}`;
  else if (f.mode === "fy") {
    const a = f.fy ?? currentFY(), b = Math.max(a, f.fyTo ?? a);
    period = a === b ? fyLabel(a).replace(/\s+/g, "-") : `${fyLabel(a).replace(/\s+/g, "-")}_to_${fyLabel(b).replace(/\s+/g, "-")}`;
  }
  return [
    "Expenses",
    safeFilePart(engineerName) || "All-Engineers",
    period,
    customer ? safeFilePart(customer) : null,
    selectedOnly ? "selected" : null,
  ].filter(Boolean).join("_") + ".zip";
}

// Packs every bill of the given expenses (stamped, named like the single download) into one ZIP.
// With no engineer filter the bills are grouped into one folder per engineer.
async function downloadExpensesZip({ expenses, zipName, groupByEngineer, onProgress }) {
  const JSZip = await loadExternalScript("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js", "JSZip");
  const zip = new JSZip();
  const used = new Set();
  const jobs = [];
  expenses.forEach(e => {
    const n = expenseBillCount(e);
    for (let i = 0; i < n; i++) jobs.push({ e, i });
  });

  let added = 0;
  for (let k = 0; k < jobs.length; k++) {
    onProgress?.(k + 1, jobs.length);
    const { e, i } = jobs[k];
    const bill = await prepareBill(e, i);
    if (!bill || !bill.url.startsWith("data:")) continue;
    const folder = groupByEngineer ? (safeFilePart(e.engineerName) || "Engineer") + "/" : "";
    let name = `${folder}${bill.baseName}.${bill.ext}`, c = 2;
    while (used.has(name)) name = `${folder}${bill.baseName}(${c++}).${bill.ext}`;
    used.add(name);
    zip.file(name, bill.url.split(",")[1], { base64: true });
    added++;
  }
  if (!added) return 0;

  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = zipName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return added;
}

async function generateExpenseReportPDF({ engineer, expenses, receivedFunds, requests, dateFrom, dateTo }) {
  const pdfFmt = (n) => "Rs. " + Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 });

  const filtered = expenses.filter(e => {
    if (engineer && e.engineerId !== engineer.id) return false;
    if (dateFrom && e.date < dateFrom) return false;
    if (dateTo && e.date > dateTo) return false;
    return true;
  });

  const filteredReqs = requests.filter(r => {
    if (engineer && r.engineerId !== engineer.id) return false;
    if (dateFrom && r.date < dateFrom) return false;
    if (dateTo && r.date > dateTo) return false;
    return true;
  });

  const filteredFunds = receivedFunds.filter(f => {
    if (dateFrom && f.date < dateFrom) return false;
    if (dateTo && f.date > dateTo) return false;
    return true;
  });

  const dateRange = `${dateFrom || "All"} to ${dateTo || "All"}`;
  
  const script = document.createElement("script");
  script.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
  document.head.appendChild(script);
  await new Promise(r => { script.onload = r; });

  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = 210, M = 16;

  pdf.setFillColor(10, 10, 10);
  pdf.rect(0, 0, W, 38, "F");
  // Gold accent bar
  pdf.setFillColor(212, 160, 23);
  pdf.rect(0, 35, W, 3, "F");
  pdf.setTextColor(212, 160, 23);
  pdf.setFontSize(20); pdf.setFont("helvetica", "bold");
  pdf.text("Field Expense Pro", M, 14);
  pdf.setFontSize(10); pdf.setFont("helvetica", "normal"); pdf.setTextColor(168, 144, 96);
  pdf.text("Field Expense Pro · Expense Report", M, 21);
  pdf.setFontSize(9); pdf.setTextColor(107, 90, 62);
  pdf.text(`Generated: ${new Date().toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" })}`, W - M, 21, { align: "right" });

  pdf.setFontSize(13); pdf.setFont("helvetica", "bold"); pdf.setTextColor(15, 23, 42);
  pdf.text(`Engineer: ${engineer ? engineer.name : "All Engineers"}`, M, 50);
  pdf.setFontSize(10); pdf.setFont("helvetica", "normal"); pdf.setTextColor(107, 114, 128);
  pdf.text(`Department: ${engineer ? (engineer.department || "—") : "—"}`, M, 57);
  pdf.text(`Period: ${dateRange}`, M, 63);

  pdf.setDrawColor(229, 231, 235); pdf.setLineWidth(0.3);
  pdf.setFillColor(249, 250, 251);
  pdf.roundedRect(M, 70, W - M*2, 42, 3, 3, "FD");
  pdf.setFontSize(9); pdf.setTextColor(107, 114, 128); pdf.setFont("helvetica", "normal");

  let summaryItems = [];
  
  if (engineer) {
    const totalApprovedAmount = filteredReqs.filter(fundCounts).reduce((s, r) => s + r.amount, 0);
    const approvedExpenses = filtered.filter(e => e.status === "approved");
    const totalSubmittedApprovedBillAmount = approvedExpenses.reduce((s, e) => s + e.amount, 0); 
    const balance = totalApprovedAmount - totalSubmittedApprovedBillAmount;

    summaryItems = [
      ["Total Approved Amount (Funds)", pdfFmt(totalApprovedAmount), "#10B981"],
      ["Total Submitted Approved Bills", pdfFmt(totalSubmittedApprovedBillAmount), "#EF4444"],
      ["Remaining Balance", pdfFmt(balance), balance < 0 ? "#EF4444" : "#D4A017"],
    ];
  } else {
    const totalReceived = filteredFunds.reduce((s, f) => s + f.amount, 0);
    const totalExpenses = filtered.reduce((s, e) => s + e.amount, 0);
    const approvedExpenses = filtered.filter(e => e.status === "approved").reduce((s, e) => s + e.amount, 0);
    const balance = totalReceived - approvedExpenses;

    summaryItems = [
      ["Total Received (period)", pdfFmt(totalReceived), "#065F46"],
      ["Total Submitted Expenses", pdfFmt(totalExpenses), "#EF4444"],
      ["Approved Expenses", pdfFmt(approvedExpenses), "#10B981"],
      ["Balance / Reimbursement", pdfFmt(balance), balance < 0 ? "#EF4444" : "#D4A017"],
    ];
  }

  summaryItems.forEach(([label, value, color], i) => {
    const x = M + (i % 2) * ((W - M*2) / 2) + 6;
    const y = 79 + Math.floor(i / 2) * 18;
    pdf.setTextColor(107, 114, 128); pdf.setFontSize(8);
    pdf.text(label, x, y);
    const [r2, g2, b2] = hexToRgb(color);
    pdf.setTextColor(r2, g2, b2); pdf.setFontSize(12); pdf.setFont("helvetica", "bold");
    pdf.text(value, x, y + 7);
    pdf.setFont("helvetica", "normal");
  });

  let y = 120;
  pdf.setFontSize(11); pdf.setFont("helvetica", "bold"); pdf.setTextColor(15, 23, 42);
  pdf.text("Expense Details", M, y); y += 6;

  pdf.setFillColor(15, 23, 42);
  pdf.rect(M, y, W - M*2, 7, "F");
  pdf.setTextColor(255,255,255); pdf.setFontSize(8); pdf.setFont("helvetica", "bold");
  const cols = [M+2, M+22, M+60, M+92, M+120, M+148];
  pdf.text("Date", cols[0], y+5);
  pdf.text("Description", cols[1], y+5);
  pdf.text("Category", cols[2], y+5);
  pdf.text("Customer", cols[3], y+5);
  pdf.text("Amount", cols[4], y+5);
  pdf.text("Status", cols[5], y+5);
  y += 8;

  pdf.setFont("helvetica", "normal"); pdf.setFontSize(8);
  filtered.forEach((exp, i) => {
    if (y > 270) { pdf.addPage(); y = 20; }
    if (i % 2 === 0) { pdf.setFillColor(249, 250, 251); pdf.rect(M, y-1, W-M*2, 7, "F"); }
    pdf.setTextColor(15, 23, 42);
    pdf.text(exp.date || "", cols[0], y+4);
    pdf.text((exp.description || "").slice(0, 22), cols[1], y+4);
    pdf.text((CATEGORIES.find(c=>c.id===exp.category)?.label || "Other").slice(0,16), cols[2], y+4);
    pdf.text((exp.customer || "—").slice(0, 16), cols[3], y+4);
    pdf.text(pdfFmt(exp.amount), cols[4], y+4);
    const sc = STATUS_CONFIG[exp.status] || STATUS_CONFIG.pending;
    const [sr, sg, sb] = hexToRgb(sc.color);
    pdf.setTextColor(sr, sg, sb);
    pdf.text(exp.status?.toUpperCase() || "", cols[5], y+4);
    pdf.setTextColor(15, 23, 42);
    y += 7;
  });

  const withAttach = filtered.filter(e => e.attachment);
  if (withAttach.length > 0) {
    pdf.setFillColor(10, 10, 10);
    pdf.rect(0, 0, W, 18, "F");
    pdf.setFillColor(212, 160, 23);
    pdf.rect(0, 16, W, 2, "F");
    pdf.setTextColor(212, 160, 23); pdf.setFontSize(13); pdf.setFont("helvetica", "bold");
    pdf.text("Bill Attachments", M, 12);

    for (let i = 0; i < withAttach.length; i++) {
      const exp = withAttach[i];
      if (!exp.attachment || !exp.attachment.startsWith("data:image")) continue;

      pdf.setFillColor(10, 10, 10);
      pdf.rect(0, 0, W, 16, "F");
      pdf.setFillColor(212, 160, 23);
      pdf.rect(0, 14, W, 2, "F");
      pdf.setTextColor(212, 160, 23); pdf.setFontSize(10); pdf.setFont("helvetica", "bold");
      pdf.text(`Bill ${i+1} of ${withAttach.length}`, M, 11);
      pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.setTextColor(168, 144, 96);
      pdf.text(`${exp.description} · ${exp.date} · ${pdfFmt(exp.amount)}`, W - M, 11, { align: "right" });

      pdf.setFillColor(249, 250, 251);
      pdf.setDrawColor(229, 231, 235);
      pdf.roundedRect(M, 20, W-M*2, 22, 2, 2, "FD");
      pdf.setTextColor(107, 114, 128); pdf.setFontSize(8); pdf.setFont("helvetica", "normal");
      pdf.text(`Description: ${exp.description}`, M+4, 27);
      pdf.text(`Date: ${exp.date}    Amount: ${pdfFmt(exp.amount)}    Status: ${exp.status?.toUpperCase()}`, M+4, 33);
      pdf.text(`Category: ${CATEGORIES.find(c=>c.id===exp.category)?.label || "Other"}    Customer: ${exp.customer || "—"}`, M+4, 39);

      try {
        const imgData = exp.attachment;
        const imgProps = pdf.getImageProperties(imgData);
        const maxW = W - M*2;
        const maxH = 210;
        let imgW = maxW, imgH = (imgProps.height / imgProps.width) * maxW;
        if (imgH > maxH) { imgH = maxH; imgW = (imgProps.width / imgProps.height) * maxH; }
        const imgX = M + (maxW - imgW) / 2;
        pdf.addImage(imgData, "JPEG", imgX, 46, imgW, imgH);
        // small "description, customer" text on the bill photo, bottom-RIGHT corner (white on dark, black on light)
        pdf.setFont("helvetica", "normal"); pdf.setFontSize(5.5);
        const stamp = `${exp.description || "-"}, ${exp.customer || "-"}`.replace(/₹/g, "Rs.");
        const stampLine = pdf.splitTextToSize(stamp, imgW - 3)[0];
        const stampW = pdf.getTextWidth(stampLine);
        const bright = await imageRegionBrightness(imgData, 1 - (stampW + 3) / imgW, 1 - 4 / imgH, 1, 1);
        if (bright < 140) pdf.setTextColor(255, 255, 255); else pdf.setTextColor(15, 23, 42);
        pdf.text(stampLine, imgX + imgW - 1.5, 46 + imgH - 1.5, { align: "right" });
      } catch (e) {
        pdf.setTextColor(107,114,128); pdf.setFontSize(10);
        pdf.text("[Image could not be rendered]", W/2, 130, { align: "center" });
      }
    }
  }

  pdf.save(`expense-report-${engineer ? engineer.name.replace(/\s+/g,"_") : "all"}-${dateFrom||"all"}-to-${dateTo||"all"}.pdf`);
}

function hexToRgb(hex) {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r ? [parseInt(r[1],16), parseInt(r[2],16), parseInt(r[3],16)] : [0,0,0];
}

// ─── NOTIFICATION SYSTEM (WITH URGENT MODAL) ──────────────────────────────────

async function requestNotifPermission() {
  if (!("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  const result = await Notification.requestPermission();
  return result;
}

function sendBrowserNotif(title, body, icon = "📢") {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  try {
    new Notification(title, { body, icon: "/exp pro.png", badge: "/exp pro.png", tag: title + body });
  } catch (e) { }
}

function useNotifications(user) {
  const [toasts, setToasts] = useState([]);
  const [notifHistory, setNotifHistory] = useState([]);
  const [unread, setUnread] = useState(0);
  const [urgentAlert, setUrgentAlert] = useState(null);
  const [permGranted, setPermGranted] = useState(Notification?.permission === "granted");
  
  // 🔥 UPDATED: Very noisy, loud continuous alarm clock sound
  const audioRef = useRef(typeof Audio !== "undefined" ? new Audio("https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg") : null);
  const alarmTimerRef = useRef(null); // auto-stop timer for the alarm
  const ALARM_MAX_MS = 30000;         // alarm rings for at most 30 seconds

  useEffect(() => {
    if (user && Notification?.permission === "default") {
      requestNotifPermission().then(p => setPermGranted(p === "granted"));
    }
  }, [user]);

  const stopSound = useCallback(() => {
    if (alarmTimerRef.current) { clearTimeout(alarmTimerRef.current); alarmTimerRef.current = null; }
    setUrgentAlert(null); // Hide the urgent modal
    // 🔥 STOP THE NOISY SOUND
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, []);

  // Make sure the alarm never keeps ringing after the component unmounts
  useEffect(() => () => {
    if (alarmTimerRef.current) clearTimeout(alarmTimerRef.current);
    if (audioRef.current) audioRef.current.pause();
  }, []);

  const addNotif = useCallback(({ title, body, icon = "📢", type = "info", actionTab = null }) => {
    const id = uid();
    const timeStr = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    
    // History & Badge
    setNotifHistory(prev => [{ id, title, body, icon, type, time: timeStr, read: false, actionTab }, ...prev.slice(0, 49)]);
    setUnread(c => c + 1);
    sendBrowserNotif(title, body);

    if (type === "urgent") {
      // SET FULL SCREEN ALERT
      setUrgentAlert({ id, title, body, icon, actionTab });
      
      // 🔥 LOOP AND PLAY NOISY SOUND
      if (audioRef.current) {
        audioRef.current.loop = true; // This forces it to play infinitely
        audioRef.current.currentTime = 0; // Start from beginning
        audioRef.current.play().catch(e => {
          console.log("Audio blocked by browser. You must interact with the page first before sound can play.", e);
        });
      }

      // ⏱️ AUTO-STOP: silence the alarm after 30 seconds (restarts if a new urgent alert arrives)
      if (alarmTimerRef.current) clearTimeout(alarmTimerRef.current);
      alarmTimerRef.current = setTimeout(stopSound, ALARM_MAX_MS);
    } else {
      // Normal silent toast for non-urgent things
      setToasts(prev => [...prev.slice(-4), { id, title, body, icon, type, actionTab }]);
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 5000);
    }
  }, [stopSound]);

  const dismissToast = useCallback((id) => setToasts(prev => prev.filter(t => t.id !== id)), []);
  
  const clearHistory = useCallback(() => { 
    setNotifHistory([]); 
    setUnread(0); 
    stopSound();
  }, [stopSound]);
  
  const markRead = useCallback(() => { 
    setNotifHistory(prev => prev.map(n => ({ ...n, read: true }))); 
    setUnread(0); 
  }, []);

  return { toasts, dismissToast, notifHistory, unread, addNotif, clearHistory, markRead, permGranted, stopSound, urgentAlert };
}

// ─── SWIGGY/RAPIDO STYLE ALERT COMPONENT ──────────────────────────────────────
function IncomingRequestAlert({ alert, onAccept, onDismiss }) {
  if (!alert) return null;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.85)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 99999, padding: 24 }}>
      <div style={{ background: "var(--bg-card)", borderRadius: 24, padding: "40px 32px", width: "100%", maxWidth: 400, textAlign: "center", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)", animation: "slideUp 0.3s ease-out" }}>
        
        {/* Pulsing Icon */}
        <div style={{ position: "relative", width: 90, height: 90, margin: "0 auto 32px" }}>
          <div style={{ position: "absolute", inset: 0, background: "#D4A017", borderRadius: "50%", animation: "pulse-ring 1.5s cubic-bezier(0.215, 0.61, 0.355, 1) infinite" }} />
          <div style={{ position: "relative", background: "linear-gradient(135deg, #8A6800, #D4A017)", width: "100%", height: "100%", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, color: "#fff", boxShadow: "0 4px 20px rgba(212,160,23,0.4)" }}>
            {alert.icon}
          </div>
        </div>

        <h2 style={{ margin: "0 0 12px", fontSize: 24, fontWeight: 800, color: "var(--text-main)" }}>{alert.title}</h2>
        <p style={{ margin: "0 0 40px", fontSize: 16, color: "var(--text-muted)", lineHeight: 1.5 }}>{alert.body}</p>
        
        <div style={{ display: "flex", gap: 12, flexDirection: "column" }}>
          <Button onClick={() => onAccept(alert)} variant="primary" style={{ width: "100%", padding: "16px", fontSize: 16, justifyContent: "center" }}>View Details</Button>
          <Button onClick={onDismiss} variant="ghost" style={{ width: "100%", padding: "14px", fontSize: 15, justifyContent: "center", border: "2px solid var(--border)", color: "var(--text-muted)" }}>Dismiss</Button>
        </div>
      </div>
      <style>{`
        @keyframes pulse-ring { 0% { transform: scale(0.9); opacity: 0.8; } 100% { transform: scale(2.2); opacity: 0; } }
        @keyframes slideUp { from { transform: translateY(40px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}</style>
    </div>
  );
}

function ToastContainer({ toasts, onDismiss, onToastClick }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-wrap" style={{ position: "fixed", bottom: 24, right: 24, zIndex: 9999, display: "flex", flexDirection: "column", gap: 10, maxWidth: 360 }}>
      {toasts.map(t => (
        <div key={t.id} 
          onClick={() => onToastClick(t)} 
          style={{
          background: t.type === "success" ? "#064E3B" : t.type === "error" ? "#7F1D1D" : t.type === "warning" ? "#78350F" : "#1E3A5F",
          color: "#fff",
          borderRadius: 14,
          padding: "14px 18px",
          boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
          display: "flex",
          alignItems: "flex-start",
          gap: 12,
          animation: "slideInRight 0.3s ease",
          borderLeft: `4px solid ${t.type === "success" ? "#10B981" : t.type === "error" ? "#EF4444" : t.type === "warning" ? "#F59E0B" : "#D4A017"}`,
          cursor: "pointer"
        }}>
          <span style={{ fontSize: 20, flexShrink: 0 }}>{t.icon}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 2 }}>{t.title}</div>
            <div style={{ fontSize: 12, opacity: 0.85 }}>{t.body}</div>
          </div>
          <button onClick={(e) => { e.stopPropagation(); onDismiss(t.id); }} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.6)", cursor: "pointer", fontSize: 16, padding: 0, flexShrink: 0 }}>✕</button>
        </div>
      ))}
      <style>{`@keyframes slideInRight { from { transform: translateX(110%); opacity:0 } to { transform: translateX(0); opacity:1 } }`}</style>
    </div>
  );
}

function NotifBell({ count, onClick }) {
  return (
    <button onClick={onClick} title="Notifications" style={{ position: "relative", background: "rgba(212,160,23,0.1)", border: "1px solid rgba(212,160,23,0.2)", borderRadius: 8, color: "#D4A017", padding: "6px 10px", cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center" }}>
      🔔
      {count > 0 && (
        <span style={{ position: "absolute", top: 2, right: 2, background: "#D4A017", color: "#0A0A0A", borderRadius: "50%", width: 16, height: 16, fontSize: 10, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{count > 9 ? "9+" : count}</span>
      )}
    </button>
  );
}

function NotifPanel({ notifs, onClear, onClose }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 4000 }} onClick={onClose}>
      <div className="notif-panel" style={{ position: "absolute", top: 58, right: 0, width: 360, maxHeight: "80vh", overflowY: "auto", background: "var(--bg-card)", borderRadius: "0 0 0 16px", boxShadow: "-4px 8px 40px rgba(0,0,0,0.3)", border: "1px solid var(--border)" }}
        onClick={e => e.stopPropagation()}>
        <div style={{ padding: "16px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong style={{ fontSize: 15 }}>🔔 Notifications</strong>
          <div style={{ display: "flex", gap: 8 }}>
            {notifs.length > 0 && <button onClick={onClear} style={{ fontSize: 12, color: "#D4A017", background: "none", border: "none", cursor: "pointer" }}>Clear all</button>}
            <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 18, cursor: "pointer", color: "var(--text-light)" }}>✕</button>
          </div>
        </div>
        {notifs.length === 0
          ? <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>No notifications yet</div>
          : notifs.map(n => (
            <div key={n.id} style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", gap: 12, alignItems: "flex-start", background: n.read ? "transparent" : "rgba(212,160,23,0.06)" }}>
              <span style={{ fontSize: 20 }}>{n.icon}</span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13, color: "var(--text-main)" }}>{n.title}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>{n.body}</div>
                <div style={{ fontSize: 11, color: "var(--text-light)", marginTop: 4 }}>{n.time}</div>
              </div>
            </div>
          ))
        }
      </div>
    </div>
  );
}

// ─── CHARTS & DASHBOARD EXTENSIONS ────────────────────────────────────────────
function SimplePieChart({ data, size = 260 }) {
  const [sel, setSel] = useState(null);

  if (!data || data.length === 0 || data.every(d => d.value === 0)) {
    return <div style={{ width: size, height: size, borderRadius: "50%", background: "var(--hover-bg)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-light)", fontSize: 12, margin: "0 auto" }}>No Data</div>;
  }

  const shown = data.filter(d => d.value > 0).sort((a, b) => b.value - a.value);
  const total = shown.reduce((s, d) => s + d.value, 0);

  // Angular range of every slice, in the same order the conic-gradient paints
  // them — this is what makes the donut clickable.
  let acc = 0;
  const slices = shown.map((d, i) => {
    const start = acc;
    acc += (d.value / total) * 360;
    return { ...d, i, start, end: acc, pct: (d.value / total) * 100 };
  });
  const gradient = slices.map(s => `${s.color} ${s.start}deg ${s.end}deg`).join(", ");

  const cx = size / 2, cy = size / 2;
  const outerR = size / 2;
  const ringW = size * 0.19;            // thickness of the coloured ring
  const innerR = outerR - ringW;        // hole radius — wide enough for the total
  const listH = size + 26;

  const pt = (r, deg) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  };

  // Outline drawn over the selected wedge so it reads as "popped out"
  const wedgePath = (s) => {
    const large = s.end - s.start > 180 ? 1 : 0;
    const end = Math.min(s.end, s.start + 359.99);
    return `M ${pt(innerR, s.start)} L ${pt(outerR, s.start)} A ${outerR} ${outerR} 0 ${large} 1 ${pt(outerR, end)} L ${pt(innerR, end)} A ${innerR} ${innerR} 0 ${large} 0 ${pt(innerR, s.start)} Z`;
  };

  // The pop-up hangs outside the ring on the side its slice sits on, so it
  // never lands on the total. Left-hand slices flip to top/bottom — a card to
  // the left of the donut would hang off the edge of the panel.
  const POP_W = 178;
  const anchorFor = (deg) => {
    const a = ((deg - 90) * Math.PI) / 180;
    const r = outerR + 8;
    let x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    let sd = deg >= 45 && deg < 135 ? "right" : deg >= 135 && deg < 255 ? "bottom" : "top";
    if (sd === "right" && typeof window !== "undefined" && window.innerWidth < 640) sd = "bottom";   // no room on the right on phones
    if (sd === "right") return { x: size + 8, y, side: sd };
    // top/bottom clear the hole vertically, and stay inside the donut's width
    y = sd === "top" ? size * 0.04 : size * 0.96;
    x = Math.min(Math.max(x, POP_W / 2), size - POP_W / 2);
    return { x, y, side: sd };
  };

  const pick = (s, deg) => setSel(prev => (prev && prev.i === s.i ? null : { ...s, ...anchorFor(deg ?? (s.start + s.end) / 2) }));

  // Map a click inside the ring back to the slice underneath it
  const handleDonutClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const dist = Math.hypot(x - cx, y - cy);
    if (dist > outerR || dist < innerR) { setSel(null); return; }   // hole or outside
    let deg = (Math.atan2(x - cx, -(y - cy)) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    const hit = slices.find(s => deg >= s.start && deg < s.end) || slices[slices.length - 1];
    pick(hit, deg);
  };

  const POP = {
    top: { transform: "translate(-50%, -100%)", arrow: { bottom: -6, left: "50%", transform: "translateX(-50%) rotate(45deg)", borderRight: 1, borderBottom: 1 } },
    bottom: { transform: "translate(-50%, 0)", arrow: { top: -6, left: "50%", transform: "translateX(-50%) rotate(45deg)", borderLeft: 1, borderTop: 1 } },
    right: { transform: "translate(0, -50%)", arrow: { left: -6, top: "50%", transform: "translateY(-50%) rotate(45deg)", borderLeft: 1, borderBottom: 1 } },
  };

  const totalStr = fmt(total);
  const totalFont = totalStr.length > 14 ? 15 : totalStr.length > 11 ? 17 : 19;

  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 20, flexWrap: "wrap" }}>

      {/* Donut — click any slice for its details */}
      <div style={{ position: "relative", width: size, height: size, flexShrink: 0, margin: "0 auto" }}>
        <div
          onClick={handleDonutClick}
          title="Click a slice for details"
          style={{ width: "100%", height: "100%", borderRadius: "50%", background: `conic-gradient(${gradient})`, cursor: "pointer" }}
        />

        {sel && (
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
            {slices.length === 1
              ? <><circle cx={cx} cy={cy} r={outerR - 1.25} fill="none" stroke="#F5F0E8" strokeWidth="2.5" /><circle cx={cx} cy={cy} r={innerR + 1.25} fill="none" stroke="#F5F0E8" strokeWidth="2.5" /></>
              : <path d={wedgePath(sel)} fill="none" stroke="#F5F0E8" strokeWidth="2.5" strokeLinejoin="round" />}
          </svg>
        )}

        {/* Hole — total, on one line */}
        <div style={{
          position: "absolute", left: cx - innerR, top: cy - innerR, width: innerR * 2, height: innerR * 2,
          borderRadius: "50%", background: "var(--bg-card)", border: "1px solid var(--border)",
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          gap: 3, padding: 8, boxSizing: "border-box", pointerEvents: "none",
        }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: "var(--text-light)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Total</span>
          <strong style={{ fontSize: totalFont, fontWeight: 800, color: "#D4A017", lineHeight: 1.1, whiteSpace: "nowrap" }}>{totalStr}</strong>
          <span style={{ fontSize: 10, color: "var(--text-light)", fontWeight: 600 }}>{shown.length} customers</span>
        </div>

        {/* Pop-up for the selected slice */}
        {sel && (() => {
          const p = POP[sel.side];
          const a = p.arrow;
          return (
            <div style={{
              position: "absolute", left: sel.x, top: sel.y, transform: p.transform,
              zIndex: 20, minWidth: 154, maxWidth: 220,
              background: "#1A1608", border: `1.5px solid ${sel.color}`, borderRadius: 12,
              padding: "10px 12px", boxShadow: "0 10px 30px rgba(0,0,0,0.6)",
              animation: "popFade 0.15s ease-out",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: sel.color, flexShrink: 0 }} />
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sel.label}</span>
                <button onClick={() => setSel(null)} style={{ marginLeft: "auto", background: "none", border: "none", color: "var(--text-light)", cursor: "pointer", fontSize: 13, lineHeight: 1, padding: 0 }}>✕</button>
              </div>
              <div style={{ fontSize: 17, fontWeight: 800, color: "#D4A017", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{fmt(sel.value)}</div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{sel.pct.toFixed(1)}% of total</div>
              <div style={{
                position: "absolute", width: 10, height: 10, background: "#1A1608",
                top: a.top, bottom: a.bottom, left: a.left, right: a.right, transform: a.transform,
                borderLeft: a.borderLeft ? `1.5px solid ${sel.color}` : undefined,
                borderTop: a.borderTop ? `1.5px solid ${sel.color}` : undefined,
                borderRight: a.borderRight ? `1.5px solid ${sel.color}` : undefined,
                borderBottom: a.borderBottom ? `1.5px solid ${sel.color}` : undefined,
              }} />
            </div>
          );
        })()}

        <style>{`@keyframes popFade { from { opacity: 0 } to { opacity: 1 } }`}</style>
      </div>

      {/* Legend — fixed columns so names and amounts line up */}
      <div style={{ flex: "1 1 280px", minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 11, color: "var(--text-light)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", padding: "0 2px" }}>
          <span>{shown.length} customer{shown.length === 1 ? "" : "s"}</span>
          <span>Amount</span>
        </div>

        <div style={{ maxHeight: listH, overflowY: "auto", display: "flex", flexDirection: "column", gap: 5, paddingRight: 4 }}>
          {slices.map(s => {
            const on = sel && sel.i === s.i;
            return (
              <div key={s.i} onClick={() => pick(s)} title={`${s.label} · ${fmt(s.value)} · ${s.pct.toFixed(1)}%`} style={{
                display: "grid", gridTemplateColumns: "11px minmax(0,1fr) 50px auto", alignItems: "center",
                gap: 10, fontSize: 13.5, background: on ? "rgba(212,160,23,0.12)" : "var(--input-bg)",
                padding: "9px 12px", borderRadius: 9, cursor: "pointer",
                border: `1px solid ${on ? "#D4A017" : "var(--border)"}`, transition: "background 0.12s, border-color 0.12s",
              }}>
                <span style={{ width: 11, height: 11, borderRadius: 3, background: s.color }} />
                <span style={{ color: on ? "var(--text-main)" : "var(--text-muted)", fontWeight: 600, textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.label}</span>
                <span style={{ color: "var(--text-light)", fontSize: 11, fontWeight: 700, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{s.pct.toFixed(1)}%</span>
                <strong style={{ color: "var(--text-main)", textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{fmt(s.value)}</strong>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SimpleColumnChart({ data, height = 220 }) {
  if (!data || data.length === 0 || data.every(d => d.value === 0)) {
    return <div style={{ padding: 32, textAlign: "center", color: "var(--text-light)", fontSize: 13 }}>No Data</div>;
  }

  const total = data.reduce((s, d) => s + d.value, 0);
  const shown = data.filter(d => d.value > 0).sort((a, b) => b.value - a.value);
  const max = Math.max(...shown.map(d => d.value));

  // Round the axis top up to a "nice" number (1/2/2.5/5/10 x a power of ten)
  const niceMax = (() => {
    const magnitude = Math.pow(10, Math.floor(Math.log10(max || 1)));
    for (const step of [1, 2, 2.5, 5, 10]) {
      if (max <= step * magnitude) return step * magnitude;
    }
    return 10 * magnitude;
  })();

  const padTop = 26, padBottom = 40, padSide = 44;
  const plotH = height - padTop - padBottom;
  const gap = 28;
  const barCount = shown.length;
  const width = Math.max(340, barCount * 100);
  const barAreaW = width - padSide * 2;
  const barW = Math.min(70, (barAreaW - gap * (barCount - 1)) / barCount);
  const usedW = barCount * barW + (barCount - 1) * gap;
  const startX = padSide + (barAreaW - usedW) / 2;
  const gridSteps = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height, display: "block" }}>
        {gridSteps.map((g, i) => {
          const y = padTop + plotH * (1 - g);
          return (
            <g key={i}>
              <line x1={padSide} y1={y} x2={width - padSide + 10} y2={y} stroke="var(--border)" strokeWidth="1" strokeDasharray={g === 0 ? "0" : "3 4"} />
              <text x={padSide - 6} y={y + 3} fontSize="9" fill="var(--text-light)" textAnchor="end">{fmt(niceMax * g).slice(0, -3)}</text>
            </g>
          );
        })}
        {shown.map((d, i) => {
          const x = startX + i * (barW + gap);
          const barH = niceMax > 0 ? (d.value / niceMax) * plotH : 0;
          const y = padTop + plotH - barH;
          return (
            <g key={i}>
              <rect x={x} y={y} width={barW} height={Math.max(barH, 2)} rx={5} fill={d.color} />
              <text x={x + barW / 2} y={y - 8} fontSize="11" fontWeight="700" fill="var(--text-main)" textAnchor="middle">{fmt(d.value).slice(0, -3)}</text>
              <text x={x + barW / 2} y={padTop + plotH + 18} fontSize="11" fontWeight="600" fill="var(--text-muted)" textAnchor="middle">{d.label}</text>
            </g>
          );
        })}
      </svg>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 14, background: "rgba(212,160,23,0.1)", padding: "8px 10px", borderRadius: 8, marginTop: 6, border: "1px solid rgba(212,160,23,0.25)" }}>
        <span style={{ color: "#D4A017", fontWeight: 800 }}>Total</span>
        <strong style={{ color: "#D4A017", fontWeight: 800 }}>{fmt(total)}</strong>
      </div>

    </div>
  );
}

function useWindowWidth() {
  const [w, setW] = useState(() => (typeof window === "undefined" ? 1024 : window.innerWidth));
  useEffect(() => {
    const h = () => setW(window.innerWidth);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);
  return w;
}

function CustomerExpenseSummary({ expenses, customers, allMonths, isAdmin, engineers, dashFilter = { mode: "all" } }) {
  const vw = useWindowWidth();
  const pieSize = Math.max(180, Math.min(260, vw - 90));   // keeps the donut inside the card on small phones
  const [selCust, setSelCust] = useState("all");
  const [selEng, setSelEng] = useState("all");

  const filtered = expenses.filter(e =>
    inRange(e.date, dashFilter) &&
    e.status === "approved" &&
    (selEng === "all" || e.engineerId === selEng)
  );

  const custNames = [...new Set(filtered.map(e => e.customer || "Unassigned"))].sort((a, b) => a.localeCompare(b));
  const chartColors = ["#3B82F6", "#10B981", "#F59E0B", "#8B5CF6", "#EF4444", "#14B8A6", "#F43F5E", "#0EA5E9"];

  const custData = custNames.map((name, i) => ({
    label: name,
    value: filtered.filter(e => (e.customer || "Unassigned") === name).reduce((s, e) => s + e.amount, 0),
    color: chartColors[i % chartColors.length]
  }));

  // If the period changes and the previously selected customer has no data in it,
  // fall back to "all" so the chart never renders empty for a stale selection.
  const activeCust = selCust !== "all" && custNames.includes(selCust) ? selCust : "all";
  const catExps = activeCust === "all" ? filtered : filtered.filter(e => (e.customer || "Unassigned") === activeCust);
  const catData = CATEGORIES.map(c => ({
    label: c.label,
    value: catExps.filter(e => e.category === c.id).reduce((s, e) => s + e.amount, 0),
    color: c.color
  }));

  return (
    <Card style={{ marginBottom: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--text-main)" }}>📍 Expenses Analysis</h3>
          <div style={{ fontSize: 12, color: "var(--text-light)", marginTop: 4 }}>Approved expenses · {rangeLabel(dashFilter)}</div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {isAdmin && engineers && (
            <select value={selEng} onChange={e => setSelEng(e.target.value)} style={{ padding: "10px 12px", borderRadius: 10, border: "1.5px solid var(--border)", background: "var(--input-bg)", color: "var(--text-main)", fontSize: 14 }}>
              <option value="all">All Engineers</option>
              {engineers.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 440px), 1fr))", gap: 24, alignItems: "start" }}>
        <div className="chart-box" style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: 20, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-main)", marginBottom: 16, textAlign: "left" }}>Expense Share by Customer</div>
          <SimplePieChart data={custData} size={pieSize} />
        </div>

        <div className="chart-box" style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: 20, minWidth: 0 }}>
           <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-main)", marginBottom: 16 }}>Category Breakdown</div>
          <SimpleColumnChart data={catData} />
          <select value={activeCust} onChange={e => setSelCust(e.target.value)} style={{ marginTop: 14, width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--input-bg)", color: "var(--text-main)", fontSize: 13 }}>
            <option value="all">All Customers</option>
            {custNames.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>
    </Card>
  );
}

// ─── COMPONENTS ───────────────────────────────────────────────────────────────

// GenRobotics logo: gear ring + G lettermark + ₹ expense badge
function GenRoboticsLogo({ size = 40 }) {
  const r = size / 2;
  const teeth = 14;
  const outerR = r * 0.96;
  const innerR = r * 0.74;
  const toothH = r * 0.13;
  const toothW = 0.16;

  // Build gear path
  let d = "";
  for (let i = 0; i < teeth; i++) {
    const a1 = (i * 2 * Math.PI) / teeth;
    const a2 = a1 + toothW;
    const a3 = a1 + Math.PI / teeth - toothW;
    const a4 = a1 + Math.PI / teeth;
    const ox = (v, a) => r + v * Math.cos(a);
    const oy = (v, a) => r + v * Math.sin(a);
    if (i === 0) d += `M ${ox(innerR, a1)} ${oy(innerR, a1)} `;
    d += `L ${ox(innerR, a1)} ${oy(innerR, a1)} `;
    d += `L ${ox(outerR, a2)} ${oy(outerR, a2)} `;
    d += `L ${ox(outerR + toothH, a2)} ${oy(outerR + toothH, a2)} `;
    d += `L ${ox(outerR + toothH, a3)} ${oy(outerR + toothH, a3)} `;
    d += `L ${ox(outerR, a3)} ${oy(outerR, a3)} `;
    d += `L ${ox(innerR, a4)} ${oy(innerR, a4)} `;
  }
  d += "Z";

  // ₹ badge size & position (bottom-right of gear)
  const badgeR = r * 0.30;
  const badgeX = r + innerR * 0.68;
  const badgeY = r + innerR * 0.68;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
      <defs>
        <radialGradient id={`grGold_${size}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#F0C040" />
          <stop offset="100%" stopColor="#8A6800" />
        </radialGradient>
        <radialGradient id={`grGoldBadge_${size}`} cx="30%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#F0C040" />
          <stop offset="100%" stopColor="#D4A017" />
        </radialGradient>
        <filter id={`grGlow_${size}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="0.8" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      {/* Outer dashed orbit ring */}
      <circle cx={r} cy={r} r={r * 0.99} fill="none" stroke="#3A2800" strokeWidth="0.6" strokeDasharray="3 2" />

      {/* Dark background circle */}
      <circle cx={r} cy={r} r={r * 0.94} fill="#0A0A0A" />

      {/* Gear ring */}
      <path d={d} fill={`url(#grGold_${size})`} filter={`url(#grGlow_${size})`} />

      {/* Inner dark circle */}
      <circle cx={r} cy={r} r={innerR * 0.90} fill="#0A0A0A" />

      {/* Inner accent ring */}
      <circle cx={r} cy={r} r={innerR * 0.87} fill="none" stroke="#D4A017" strokeWidth="0.8" />

      {/* 4 dot accents at cardinal points on inner ring */}
      {[0, 1, 2, 3].map(i => {
        const a = (i * Math.PI) / 2;
        return <circle key={i} cx={r + innerR * 0.87 * Math.cos(a)} cy={r + innerR * 0.87 * Math.sin(a)} r={r * 0.028} fill="#F0C040" />;
      })}

      {/* Bold G lettermark */}
      <text
        x={r} y={r * 1.32}
        textAnchor="middle"
        fontSize={r * 1.0}
        fontWeight="900"
        fontFamily="'Arial Black', Impact, sans-serif"
        fill={`url(#grGold_${size})`}
      >G</text>

      {/* ₹ badge circle */}
      <circle cx={badgeX} cy={badgeY} r={badgeR + r * 0.04} fill="#0A0A0A" />
      <circle cx={badgeX} cy={badgeY} r={badgeR} fill="#1A1000" stroke={`url(#grGoldBadge_${size})`} strokeWidth="1.2" />
      <text
        x={badgeX} y={badgeY + badgeR * 0.42}
        textAnchor="middle"
        fontSize={badgeR * 1.1}
        fontWeight="900"
        fontFamily="Arial, sans-serif"
        fill="#F0C040"
      >₹</text>
    </svg>
  );
}

function Avatar({ user, size = 36 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", background: "linear-gradient(135deg, #8A6800, #D4A017)",
      display: "flex", alignItems: "center", justifyContent: "center", color: "#0A0A0A", fontWeight: 800,
      fontSize: size * 0.35, flexShrink: 0, border: "1.5px solid #D4A017",
    }}>{user.avatar || initials(user.name)}</div>
  );
}

function Badge({ status }) {
  const c = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span style={{
      padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, color: c.color,
      background: c.bg, letterSpacing: "0.04em", textTransform: "uppercase",
    }}>{c.label}</span>
  );
}

function Card({ children, style, onClick, className }) {
  return <div className={className ? `card ${className}` : "card"} onClick={onClick} style={{ background: "var(--bg-card)", borderRadius: 16, border: "1px solid var(--border)", boxShadow: "0 2px 12px rgba(0,0,0,0.4)", padding: 24, color: "var(--text-main)", ...style }}>{children}</div>;
}

function Button({ children, onClick, variant = "primary", disabled, style, small }) {
  const base = {
    border: "none", borderRadius: small ? 8 : 10, cursor: disabled ? "not-allowed" : "pointer",
    fontWeight: 700, fontSize: small ? 12 : 14, padding: small ? "6px 14px" : "10px 22px",
    transition: "all 0.15s", opacity: disabled ? 0.5 : 1, display: "inline-flex", alignItems: "center", gap: 6, ...style,
  };
  const variants = {
    primary: { background: "linear-gradient(135deg,#8A6800,#D4A017)", color: "#0A0A0A" },
    success: { background: "linear-gradient(135deg,#1A4A1A,#22C55E)", color: "#fff" },
    danger: { background: "linear-gradient(135deg,#4A1A1A,#EF4444)", color: "#fff" },
    ghost: { background: "transparent", color: "var(--text-main)" },
    outline: { background: "transparent", color: "#D4A017", border: "1.5px solid #D4A017" },
    warning: { background: "linear-gradient(135deg,#4A3000,#F59E0B)", color: "#0A0A0A" },
    teal: { background: "linear-gradient(135deg,#0F4A44,#14B8A6)", color: "#fff" },
    purple: { background: "linear-gradient(135deg,#2A1A5A,#8B5CF6)", color: "#fff" },
  };
  return <button className="btn" style={{ ...base, ...variants[variant] }} onClick={onClick} disabled={disabled}>{children}</button>;
}

const inputStyle = { width: "100%", padding: "10px 12px", borderRadius: 10, border: "1.5px solid var(--border)", fontSize: 14, background: "var(--input-bg)", color: "var(--text-main)", boxSizing: "border-box" };

function Field({ label, children }) {
  return <div style={{ marginBottom: 14 }}><label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</label>{children}</div>;
}

function CustomerDropdown({ value, onChange, customers }) {
  const [search, setSearch] = useState(value || "");
  const [open, setOpen] = useState(false);
  const ref = useRef();
  const valueRef = useRef(value);
  useEffect(() => { valueRef.current = value; }, [value]);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.code && c.code.toLowerCase().includes(search.toLowerCase()))
  ).sort((a, b) => a.name.localeCompare(b.name));

  const select = (c) => { onChange(c.name); setSearch(c.name); setOpen(false); };
  const clear = () => { onChange(""); setSearch(""); };

  // Typing only filters the list — it never touches the actual selected value.
  // The real value only ever changes when a real customer is clicked (select()),
  // so a typed name can never be submitted as-is.
  const handleTyping = (e) => {
    setSearch(e.target.value);
    setOpen(true);
  };

  const handleBlur = () => {
    // If the box still shows leftover search text (no selection was made),
    // snap the display back to whatever is actually selected. Reads from a
    // ref (not the closured value) so this can't act on stale data.
    setTimeout(() => setSearch(valueRef.current || ""), 150);
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div style={{ display: "flex", gap: 6 }}>
        <input
          value={search}
          onChange={handleTyping}
          onFocus={() => setOpen(true)}
          onBlur={handleBlur}
          placeholder="Select customer from list..."
          style={{ ...inputStyle, flex: 1 }}
        />
        {search && <button onClick={clear} style={{ background: "none", border: "none", color: "var(--text-light)", cursor: "pointer", fontSize: 16, padding: "0 6px" }}>✕</button>}
      </div>
      {open && filtered.length > 0 && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "var(--bg-card)", border: "1.5px solid var(--border)", borderRadius: 10, zIndex: 500, maxHeight: 200, overflowY: "auto", boxShadow: "0 4px 16px rgba(0,0,0,0.12)", marginTop: 4 }}>
          {filtered.map(c => (
            <div key={c.id} onMouseDown={e => e.preventDefault()} onClick={() => select(c)} style={{ padding: "10px 14px", cursor: "pointer", borderBottom: "1px solid var(--hover-bg)", display: "flex", justifyContent: "space-between", color: "var(--text-main)" }}
              onMouseEnter={e => e.currentTarget.style.background = "var(--hover-bg)"}
              onMouseLeave={e => e.currentTarget.style.background = ""}
            >
              <span style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</span>
              {c.code && <span style={{ fontSize: 11, color: "var(--text-light)" }}>{c.code}</span>}
            </div>
          ))}
        </div>
      )}
      {open && search && filtered.length === 0 && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "var(--bg-card)", border: "1.5px solid var(--border)", borderRadius: 10, zIndex: 500, padding: "10px 14px", color: "var(--text-light)", fontSize: 13, marginTop: 4 }}>
          No matching customer. Ask admin to add it in Database first.
        </div>
      )}
    </div>
  );
}

function DateRangeFilter({ filter, onChange, allMonths }) {
  const fyA = filter.fy ?? currentFY();
  const fyB = Math.max(fyA, filter.fyTo ?? fyA);
  const fyOptions = fyListFrom(allMonths, [filter.fy, filter.fyTo]);
  const setMode = (mode) => onChange({ ...filter, mode, fy: filter.fy ?? currentFY(), fyTo: filter.fyTo ?? filter.fy ?? currentFY() });
  const setFrom = (v) => { const a = +v; onChange({ ...filter, fy: a, fyTo: Math.max(a, filter.fyTo ?? a) }); };
  const setTo = (v) => { const b = +v; onChange({ ...filter, fyTo: b, fy: Math.min(b, filter.fy ?? b) }); };
  const ctl = { ...inputStyle, width: "auto", padding: "8px 14px" };
  return (
    <div className="drf" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
      <select value={filter.mode} onChange={e => setMode(e.target.value)} style={{ ...ctl, fontWeight: 600 }}>
        <option value="all">All Time</option>
        <option value="fy">Financial Year (FY)</option>
        <option value="month">By Month</option>
        <option value="custom">Custom Range</option>
      </select>
      {filter.mode === "fy" && (
        <>
          <select value={fyA} onChange={e => setFrom(e.target.value)} style={ctl} aria-label="From financial year">
            {fyOptions.map(y => <option key={y} value={y}>{fyLabel(y)}</option>)}
          </select>
          <span style={{ color: "var(--text-muted)", fontSize: 13 }}>to</span>
          <select value={fyB} onChange={e => setTo(e.target.value)} style={ctl} aria-label="To financial year">
            {fyOptions.map(y => <option key={y} value={y}>{fyLabel(y)}</option>)}
          </select>
        </>
      )}
      {filter.mode === "month" && (
        <select value={filter.month} onChange={e => onChange({ ...filter, month: e.target.value })} style={ctl}>
          {allMonths.map(m => <option key={m} value={m}>{new Date(m + "-01").toLocaleString("en-IN", { month: "long", year: "numeric" })}</option>)}
          {!allMonths.includes(filter.month) && filter.month && <option value={filter.month}>{new Date(filter.month + "-01").toLocaleString("en-IN", { month: "long", year: "numeric" })}</option>}
        </select>
      )}
      {filter.mode === "custom" && (
        <>
          <input type="date" value={filter.from} onChange={e => onChange({ ...filter, from: e.target.value })} style={{ ...ctl, padding: "8px 12px" }} />
          <span style={{ color: "var(--text-muted)", fontSize: 13 }}>to</span>
          <input type="date" value={filter.to} onChange={e => onChange({ ...filter, to: e.target.value })} style={{ ...ctl, padding: "8px 12px" }} />
        </>
      )}
    </div>
  );
}

// ─── MULTI-BILL VIEWER ───────────────────────────────────────────────────────
function MultiBillViewer({ bills, exp, onClose, onDownload }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const bill = bills[activeIdx] || {};
  const isImg = bill.data?.startsWith("data:image");
  const isPdf = bill.data?.startsWith("data:application/pdf");

  return (
    <div className="modal-overlay" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2000, padding: 20 }}>
      <div style={{ background: "var(--bg-card)", borderRadius: 16, maxWidth: 720, width: "100%", maxHeight: "92vh", display: "flex", flexDirection: "column", color: "var(--text-main)" }}>

        {/* Header */}
        <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexShrink: 0, flexWrap: "wrap", gap: 8 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>{exp.description}</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
              {exp.date} · {fmt(exp.amount)}
              {bills.length > 1 && <span style={{ marginLeft: 8, background: "rgba(212,160,23,0.15)", color: "#D4A017", padding: "1px 8px", borderRadius: 10, fontWeight: 700, fontSize: 11 }}>{bills.length} Bills</span>}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Button small variant="outline" onClick={() => onDownload(activeIdx)}>⬇️ Download</Button>
            <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "var(--text-light)", lineHeight: 1 }}>✕</button>
          </div>
        </div>

        {/* Bill tabs — only when multiple */}
        {bills.length > 1 && (
          <div style={{ display: "flex", gap: 6, padding: "10px 18px", borderBottom: "1px solid var(--border)", flexWrap: "wrap", flexShrink: 0 }}>
            {bills.map((b, i) => (
              <button
                key={i}
                onClick={() => setActiveIdx(i)}
                style={{
                  padding: "5px 14px", borderRadius: 20, border: "none", cursor: "pointer",
                  fontWeight: 600, fontSize: 12,
                  background: activeIdx === i ? "linear-gradient(135deg,#8A6800,#D4A017)" : "var(--hover-bg)",
                  color: activeIdx === i ? "#0A0A0A" : "var(--text-muted)",
                  transition: "all 0.15s",
                }}
              >
                {b.data?.startsWith("data:image") ? "🖼️" : "📄"} Bill {i + 1}
              </button>
            ))}
          </div>
        )}

        {/* Viewer */}
        <div style={{ flex: 1, overflow: "auto", padding: 20, textAlign: "center" }}>
          <div style={{ fontSize: 12, color: "var(--text-light)", marginBottom: 10 }}>{bill.name}</div>
          {isImg && <img src={bill.data} alt={`bill ${activeIdx + 1}`} style={{ maxWidth: "100%", borderRadius: 8 }} />}
          {isPdf && <iframe className="bill-frame" src={bill.data} style={{ width: "100%", height: 500, border: "none", borderRadius: 8 }} title={`bill-${activeIdx + 1}`} />}
          {!isImg && !isPdf && <p style={{ color: "var(--text-muted)" }}>Preview not available for this file type.</p>}
        </div>

        {/* Navigation arrows for multiple bills */}
        {bills.length > 1 && (
          <div style={{ padding: "12px 18px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
            <Button small variant="ghost" onClick={() => setActiveIdx(i => Math.max(0, i - 1))} disabled={activeIdx === 0} style={{ border: "1px solid var(--border)" }}>
              ← Previous
            </Button>
            <span style={{ fontSize: 13, color: "var(--text-muted)" }}>{activeIdx + 1} of {bills.length}</span>
            <Button small variant="ghost" onClick={() => setActiveIdx(i => Math.min(bills.length - 1, i + 1))} disabled={activeIdx === bills.length - 1} style={{ border: "1px solid var(--border)" }}>
              Next →
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── LOGIN ────────────────────────────────────────────────────────────────────
function Login({ onLogin, users, usersLoaded, onRetry }) {
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const allUsers = users;
  const loginInput = { ...inputStyle, fontSize: 16, height: 46, lineHeight: "normal", display: "block", margin: 0, textAlign: "left", WebkitAppearance: "menulist" };
  const ready = usersLoaded && allUsers.length > 0;

  // Progress bar: creeps forward while users are loading, jumps to 100% when they arrive.
  const [pct, setPct] = useState(5);
  const [secs, setSecs] = useState(0);
  const [shown, setShown] = useState(false); // keeps the 100% bar visible for a moment
  useEffect(() => {
    if (ready) { setPct(100); const t = setTimeout(() => setShown(true), 500); return () => clearTimeout(t); }
    setShown(false); setPct(5); setSecs(0);
    const t = setInterval(() => {
      setSecs(x => x + 1);
      setPct(p => (p < 90 ? p + (90 - p) * 0.12 : p)); // slows down as it nears 90%
    }, 500);
    return () => clearInterval(t);
  }, [ready]);
  const slow = !ready && secs >= 20; // 10 s+ (ticks are 0.5 s)
  const status = ready ? "Ready — select your user" : secs < 4 ? "Connecting to server…" : "Loading users…";
  const retry = () => { setSecs(0); setPct(5); onRetry && onRetry(); };
  
  const handle = () => {
    const u = allUsers.find(u => u.id === id && u.password === pw);
    if (u) onLogin(u); else setErr("Invalid credentials. Try again.");
  };

  return (
    <div style={{ minHeight: "100dvh", boxSizing: "border-box", width: "100%", overflowX: "hidden", display: "flex", alignItems: "center", justifyContent: "center", padding: "env(safe-area-inset-top, 0px) 0 env(safe-area-inset-bottom, 0px)", background: "radial-gradient(ellipse at top, #1A1200 0%, #0A0A0A 60%)" }}>
      <div style={{ textAlign: "center", width: "100%", maxWidth: 420, padding: "16px 16px", boxSizing: "border-box" }}>
        
        {/* Gold decorative line top */}
        <div style={{ width: 60, height: 3, background: "linear-gradient(90deg, transparent, #D4A017, transparent)", margin: "0 auto 28px", borderRadius: 2 }} />

        <div style={{ display: "flex", justifyContent: "center", margin: "0 auto 16px" }}>
          <GenRoboticsLogo size={100} />
        </div>

        <h1 style={{ color: "#D4A017", fontSize: 26, fontWeight: 900, margin: "0 0 2px", letterSpacing: "-0.03em" }}>Field Expense Pro</h1>
        
        <p style={{ color: "#4A3B28", fontSize: 12, margin: "0 0 28px" }}>Field Engineer Expense Management</p>

        {/* LOADING PROGRESS — visible until the user list has arrived */}
        {!shown && (
          <div role="status" aria-live="polite" style={{ marginBottom: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, color: "#D4A017", marginBottom: 6 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {!ready && <span style={{ width: 12, height: 12, border: "2px solid rgba(212,160,23,0.3)", borderTopColor: "#D4A017", borderRadius: "50%", display: "inline-block", animation: "loginSpin 0.8s linear infinite" }} />}
                {status}
              </span>
              <span>{Math.round(pct)}%</span>
            </div>
            <div style={{ height: 6, borderRadius: 4, background: "#1F1A0C", overflow: "hidden" }}>
              <div style={{ height: "100%", width: pct + "%", background: "linear-gradient(90deg, #8A6A10, #D4A017)", borderRadius: 4, transition: "width 0.5s ease" }} />
            </div>
            {slow && (
              <div style={{ marginTop: 10, fontSize: 12, color: "#A89060" }}>
                Taking longer than usual — check your internet connection.{" "}
                <button onClick={retry} style={{ background: "none", border: "1px solid #D4A017", color: "#D4A017", borderRadius: 6, padding: "2px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Retry</button>
              </div>
            )}
            <style>{"@keyframes loginSpin { to { transform: rotate(360deg); } }"}</style>
          </div>
        )}

        <Card style={{ border: "1px solid #2A2416", background: "#111008", textAlign: "left", padding: "20px 16px", boxSizing: "border-box" }}>
          <div style={{ marginBottom: 16 }}><label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#A89060", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.08em" }}>User ID</label>
            <select value={id} onChange={e => setId(e.target.value)} style={loginInput} disabled={!ready}>
              <option value="">{!ready ? "Loading users..." : "Select user..."}</option>
              {allUsers.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
            </select>
          </div>
          <div style={{ marginBottom: 20 }}><label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#A89060", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.08em" }}>Password</label>
            <input type="password" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === "Enter" && handle()} placeholder="Enter password" style={loginInput} />
          </div>
          {err && <p style={{ color: "#EF4444", fontSize: 13, margin: "0 0 12px" }}>{err}</p>}
          <Button onClick={handle} style={{ width: "100%" }} disabled={!ready || !id || !pw}>{ready ? "Sign In →" : "Loading…"}</Button>
        </Card>
        <div style={{ marginTop: 24, fontSize: 11, color: "#2A2010", fontWeight: 600, letterSpacing: "0.06em" }}>© Field Expense Pro</div>
      </div>
    </div>
  );
}

// ─── ADMIN DATABASE PANEL ─────────────────────────────────────────────────────
function AdminDatabase({ users, customers, onSaveUser, onDeleteUser, onSaveCustomer, onDeleteCustomer }) {
  const [activeTab, setActiveTab] = useState("engineers");
  const [showEngForm, setShowEngForm] = useState(false);
  const [editEng, setEditEng] = useState(null);
  const [showCustForm, setShowCustForm] = useState(false);
  const [editCust, setEditCust] = useState(null);
  const [custSearch, setCustSearch] = useState("");

  const engineers = users.filter(u => u.role === "engineer");
  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(custSearch.toLowerCase()) ||
    (c.code && c.code.toLowerCase().includes(custSearch.toLowerCase()))
  ).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 800, color: "var(--text-main)" }}>🗄️ Database Management</h2>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>Manage engineers, login credentials and customer list</p>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {[{ id: "engineers", label: "👷 Engineers", count: engineers.length }, { id: "customers", label: "👥 Customers", count: customers.length }].map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
            padding: "8px 18px", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 600, fontSize: 13,
            background: activeTab === t.id ? "linear-gradient(135deg,#8A6800,#D4A017)" : "var(--hover-bg)",
            color: activeTab === t.id ? "#0A0A0A" : "var(--text-main)"
          }}>{t.label} <span style={{ opacity: 0.7, fontSize: 11 }}>({t.count})</span></button>
        ))}
      </div>

      {activeTab === "engineers" && (
        <>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
            <Button onClick={() => { setEditEng(null); setShowEngForm(true); }}>+ Add Engineer</Button>
          </div>
          <Card>
            {engineers.length === 0 && <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-light)" }}>No engineers yet. Add one above.</div>}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {engineers.map(eng => (
                <div key={eng.id} className="item-row" style={{ padding: "14px 16px", background: "var(--input-bg)", borderRadius: 12, border: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 14 }}>
                  <Avatar user={eng} size={40} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text-main)" }}>{eng.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-light)" }}>{eng.department || "—"} · ID: {eng.id}</div>
                    <div style={{ fontSize: 12, color: "var(--text-light)" }}>Password: {"•".repeat(eng.password?.length || 6)}</div>
                  </div>
                  <div className="item-side item-actions" style={{ display: "flex", gap: 6 }}>
                    <Button small variant="outline" onClick={() => { setEditEng(eng); setShowEngForm(true); }}>✏️ Edit</Button>
                    <Button small variant="danger" onClick={() => onDeleteUser(eng.id)}>🗑️</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      {activeTab === "customers" && (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 12, flexWrap: "wrap" }}>
            <input value={custSearch} onChange={e => setCustSearch(e.target.value)} placeholder="🔍 Search customers..." className="db-search" style={{ ...inputStyle, maxWidth: 300 }} />
            <Button onClick={() => { setEditCust(null); setShowCustForm(true); }}>+ Add Customer</Button>
          </div>
          <Card>
            {filteredCustomers.length === 0 && <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-light)" }}>No customers found.</div>}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {filteredCustomers.map(c => (
                <div key={c.id} className="item-row" style={{ padding: "12px 16px", background: "var(--input-bg)", borderRadius: 10, border: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#7C3AED,#5B21B6)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
                    {c.name[0].toUpperCase()}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text-main)" }}>{c.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-light)" }}>{c.code ? `Code: ${c.code}` : ""}{c.location ? ` · ${c.location}` : ""}</div>
                  </div>
                  <div className="item-side item-actions" style={{ display: "flex", gap: 6 }}>
                    <Button small variant="outline" onClick={() => { setEditCust(c); setShowCustForm(true); }}>✏️ Edit</Button>
                    <Button small variant="danger" onClick={() => onDeleteCustomer(c.id)}>🗑️</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      {showEngForm && <EngineerFormModal editItem={editEng} onSave={onSaveUser} onClose={() => { setShowEngForm(false); setEditEng(null); }} existingIds={users.map(u => u.id)} />}
      {showCustForm && <CustomerFormModal editItem={editCust} onSave={onSaveCustomer} onClose={() => { setShowCustForm(false); setEditCust(null); }} />}
    </div>
  );
}

// ─── MODALS & FORMS ──────────────────────────────────────────────────────────
function EngineerFormModal({ editItem, onSave, onClose, existingIds }) {
  const [name, setName] = useState(editItem?.name || "");
  const [department, setDepartment] = useState(editItem?.department || "");
  const [password, setPassword] = useState(editItem?.password || "");
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState("");

  const submit = () => {
    if (!name.trim() || !password.trim()) { setErr("Name and password are required."); return; }
    const id = editItem?.id || "eng_" + uid();
    onSave({
      id, name: name.trim(), department: department.trim(),
      password: password.trim(), role: "engineer",
      avatar: initials(name.trim()),
    });
    onClose();
  };

  return (
    <div className="modal-overlay" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 3000, padding: 16 }}>
      <Card style={{ width: "100%", maxWidth: 440 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>👷 {editItem ? "Edit Engineer" : "Add Engineer"}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "var(--text-light)" }}>✕</button>
        </div>
        <Field label="Full Name"><input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Arjun Menon" style={inputStyle} /></Field>
        <Field label="Department / Region"><input value={department} onChange={e => setDepartment(e.target.value)} placeholder="e.g. South Kerala" style={inputStyle} /></Field>
        <Field label="Password">
          <div style={{ display: "flex", gap: 6 }}>
            <input type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Set login password" style={{ ...inputStyle, flex: 1 }} />
            <button onClick={() => setShowPw(!showPw)} style={{ background: "var(--hover-bg)", border: "none", borderRadius: 8, padding: "0 10px", cursor: "pointer", fontSize: 16 }}>{showPw ? "🙈" : "👁️"}</button>
          </div>
        </Field>
        {editItem && <div style={{ background: "#FEF3C7", borderRadius: 8, padding: "8px 12px", fontSize: 12, color: "#92400E", marginBottom: 12 }}>⚠️ Engineer ID cannot be changed: <strong>{editItem.id}</strong></div>}
        {err && <p style={{ color: "#EF4444", fontSize: 13, margin: "0 0 12px" }}>{err}</p>}
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <Button onClick={onClose} variant="ghost" style={{ flex: 1, border: "1px solid var(--border)" }}>Cancel</Button>
          <Button onClick={submit} disabled={!name || !password} style={{ flex: 1 }}>{editItem ? "Update" : "Add Engineer"}</Button>
        </div>
      </Card>
    </div>
  );
}

function CustomerFormModal({ editItem, onSave, onClose }) {
  const [name, setName] = useState(editItem?.name || "");
  const [code, setCode] = useState(editItem?.code || "");
  const [location, setLocation] = useState(editItem?.location || "");
  const [contact, setContact] = useState(editItem?.contact || "");

  const submit = () => {
    if (!name.trim()) return;
    onSave({ id: editItem?.id || "cust_" + uid(), name: name.trim(), code: code.trim(), location: location.trim(), contact: contact.trim() });
    onClose();
  };

  return (
    <div className="modal-overlay" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 3000, padding: 16 }}>
      <Card style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>👥 {editItem ? "Edit Customer" : "Add Customer"}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "var(--text-light)" }}>✕</button>
        </div>
        <Field label="Customer Name *"><input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. BSNL Kochi" style={inputStyle} /></Field>
        <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="Customer Code"><input value={code} onChange={e => setCode(e.target.value)} placeholder="e.g. BSN-001" style={inputStyle} /></Field>
          <Field label="Location"><input value={location} onChange={e => setLocation(e.target.value)} placeholder="e.g. Ernakulam" style={inputStyle} /></Field>
        </div>
        <Field label="Contact / Notes"><input value={contact} onChange={e => setContact(e.target.value)} placeholder="Contact person or notes" style={inputStyle} /></Field>
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <Button onClick={onClose} variant="ghost" style={{ flex: 1, border: "1px solid var(--border)" }}>Cancel</Button>
          <Button onClick={submit} disabled={!name} style={{ flex: 1 }}>{editItem ? "Update" : "Add Customer"}</Button>
        </div>
      </Card>
    </div>
  );
}

function ExpenseReportModal({ engineers, expenses, receivedFunds, requests, onClose }) {
  const [selEng, setSelEng] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [fyA, setFyA] = useState("");
  const [fyB, setFyB] = useState("");
  const [loading, setLoading] = useState(false);

  // Pick a financial year (or a range of them) — fills the From / To dates (1 Apr → 31 Mar).
  const fyOptions = fyListFrom([...expenses.map(e => e.date), ...requests.map(r => r.date), ...receivedFunds.map(f => f.date)]);
  const pickFY = (a, b) => {
    if (a === "") { setFyA(""); setFyB(""); setDateFrom(""); setDateTo(""); return; }
    const na = +a;
    const nb = Math.max(na, b === "" ? na : +b);
    setFyA(String(na)); setFyB(String(nb)); setDateFrom(fyStart(na)); setDateTo(fyEnd(nb));
  };

  const engineer = engineers.find(e => e.id === selEng) || null;
  const filtered = expenses.filter(e => {
    if (selEng && e.engineerId !== selEng) return false;
    if (dateFrom && e.date < dateFrom) return false;
    if (dateTo && e.date > dateTo) return false;
    return true;
  });
  
  const filteredReqs = requests.filter(r => {
    if (selEng && r.engineerId !== selEng) return false;
    if (dateFrom && r.date < dateFrom) return false;
    if (dateTo && r.date > dateTo) return false;
    return true;
  });

  const filteredFunds = receivedFunds.filter(f => {
    if (dateFrom && f.date < dateFrom) return false;
    if (dateTo && f.date > dateTo) return false;
    return true;
  });

  const totalReceived = filteredFunds.reduce((s, f) => s + f.amount, 0);
  const totalExp = filtered.reduce((s, e) => s + e.amount, 0);
  const approvedExp = filtered.filter(e => e.status === "approved").reduce((s, e) => s + e.amount, 0);
  const totalApprovedFunds = filteredReqs.filter(fundCounts).reduce((s, r) => s + r.amount, 0);

  const download = async () => {
    setLoading(true);
    try { await generateExpenseReportPDF({ engineer, expenses, receivedFunds, requests, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined }); } 
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 3000, padding: 16 }}>
      <Card style={{ width: "100%", maxWidth: 500 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>📥 Download Expense Report</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "var(--text-light)" }}>✕</button>
        </div>
        <Field label="Select Engineer">
          <select value={selEng} onChange={e => setSelEng(e.target.value)} style={inputStyle}>
            <option value="">All Engineers (Overall Report)</option>
            {engineers.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </Field>
        <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="Financial Year — From">
            <select value={fyA} onChange={e => pickFY(e.target.value, fyB)} style={inputStyle}>
              <option value="">Any (use dates below)</option>
              {fyOptions.map(y => <option key={y} value={y}>{fyLabel(y)}</option>)}
            </select>
          </Field>
          <Field label="Financial Year — To">
            <select value={fyB} onChange={e => pickFY(fyA || e.target.value, e.target.value)} style={inputStyle}>
              <option value="">Same as From</option>
              {fyOptions.map(y => <option key={y} value={y}>{fyLabel(y)}</option>)}
            </select>
          </Field>
        </div>
        <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="Date From"><input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setFyA(""); setFyB(""); }} style={inputStyle} /></Field>
          <Field label="Date To"><input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setFyA(""); setFyB(""); }} style={inputStyle} /></Field>
        </div>

        <div style={{ background: "var(--input-bg)", borderRadius: 12, padding: 16, marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 10 }}>Report Preview</div>
          <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {[
              ["Target", engineer?.name || "All Engineers"],
              ["Expenses in range", filtered.length + " entries"],
              engineer ? ["Total Approved Funds", fmt(totalApprovedFunds)] : ["Total Received Funds", fmt(totalReceived)],
              engineer ? ["Approved Submitted Bills", fmt(approvedExp)] : ["Total Submitted Expenses", fmt(totalExp)],
              engineer ? ["Remaining Balance", fmt(totalApprovedFunds - approvedExp)] : ["Overall Balance", fmt(totalReceived - approvedExp)],
            ].map(([k, v]) => (
              <div key={k} style={{ fontSize: 12 }}><span style={{ color: "var(--text-light)" }}>{k}: </span><span style={{ fontWeight: 600, color: "var(--text-main)" }}>{v}</span></div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <Button onClick={onClose} variant="ghost" style={{ flex: 1, border: "1px solid var(--border)" }}>Cancel</Button>
          <Button onClick={download} disabled={loading} variant="success" style={{ flex: 1 }}>{loading ? "⏳ Generating..." : "📥 Download PDF"}</Button>
        </div>
      </Card>
    </div>
  );
}

function ReceivedFundModal({ onSave, onClose, editItem }) {
  const [amount, setAmount] = useState(editItem?.amount || "");
  const [date, setDate] = useState(editItem?.date || today());
  const [purpose, setPurpose] = useState(editItem?.purpose || "");
  const [pfrNo, setPfrNo] = useState(editItem?.pfrNo || "");
  const [source, setSource] = useState(editItem?.source || "");
  const [remarks, setRemarks] = useState(editItem?.remarks || "");

  const submit = () => {
    if (!amount || !date || !purpose) return;
    onSave({ id: editItem?.id || uid(), amount: parseFloat(amount), date, purpose, pfrNo, source, remarks, createdAt: editItem?.createdAt || today() });
    onClose();
  };

  return (
    <div className="modal-overlay" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 3000, padding: 16, overflowY: "auto" }}>
      <Card style={{ width: "100%", maxWidth: 480, margin: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>💵 {editItem ? "Edit" : "Add"} Received Fund</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "var(--text-light)" }}>✕</button>
        </div>
        <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="Amount Received (₹)"><input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" style={inputStyle} /></Field>
          <Field label="Received Date"><input type="date" value={date} onChange={e => setDate(e.target.value)} style={inputStyle} /></Field>
        </div>
        <Field label="Purpose"><input value={purpose} onChange={e => setPurpose(e.target.value)} placeholder="Purpose of this fund" style={inputStyle} /></Field>
        <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="PFR No."><input value={pfrNo} onChange={e => setPfrNo(e.target.value)} placeholder="PFR number" style={inputStyle} /></Field>
          <Field label="Source / From"><input value={source} onChange={e => setSource(e.target.value)} placeholder="Fund source" style={inputStyle} /></Field>
        </div>
        <Field label="Remarks (optional)"><textarea value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Any additional notes..." rows={2} style={{ ...inputStyle, resize: "vertical" }} /></Field>
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <Button onClick={onClose} variant="ghost" style={{ flex: 1, border: "1px solid var(--border)" }}>Cancel</Button>
          <Button onClick={submit} disabled={!amount || !date || !purpose} style={{ flex: 1 }}>{editItem ? "Update" : "Add Fund"}</Button>
        </div>
      </Card>
    </div>
  );
}

function AdminReviewModal({ item, type, onClose, onApprove, onReject, onComment, customers, entryNo }) {
  const [amount, setAmount] = useState(item.amount);
  const [customer, setCustomer] = useState(item.customer || "");
  const [date, setDate] = useState(item.date || "");
  const [comment, setComment] = useState("");
  const [showCommentError, setShowCommentError] = useState(false);
  // Bills of the expense, so the admin can check the invoice without leaving the review window
  const bills = type !== "expense" ? [] : (item.attachments?.length > 0 ? item.attachments : item.attachment ? [{ data: item.attachment, name: item.attachName || "bill" }] : []);
  const [billIdx, setBillIdx] = useState(0);
  const [zoom, setZoom] = useState(false);
  const bill = bills[billIdx] || {};
  const billIsImg = bill.data?.startsWith("data:image");
  const billIsPdf = bill.data?.startsWith("data:application/pdf");
  // Fund requests (and direct funds) record WHO transferred the money — same choices as the engineer's "Received Fund" form.
  const isFund = type !== "expense";
  const prevFrom = item.receivedFrom || "";
  const [from, setFrom] = useState(FUND_SOURCES.includes(prevFrom) ? prevFrom : prevFrom ? "Other" : "");
  const [otherName, setOtherName] = useState(FUND_SOURCES.includes(prevFrom) ? "" : prevFrom);
  const [showFromError, setShowFromError] = useState(false);
  const finalFrom = from === "Other" ? otherName.trim() : from;
  const amountChanged = parseFloat(amount) !== item.amount;
  const customerChanged = item.customer !== undefined && customer !== (item.customer || "");
  const dateChanged = date !== item.date;
  const changed = amountChanged || customerChanged || dateChanged;

  const handleApprove = () => {
    if (isFund && !finalFrom) { setShowFromError(true); return; }
    if (changed && !comment.trim()) { setShowCommentError(true); return; }
    onApprove(item.id, parseFloat(amount), comment, item.amount, customer, item.customer, date, item.date, isFund ? finalFrom : undefined);
    onClose();
  };

  // Save a comment only — status, amount, customer and date stay untouched
  const handleCommentOnly = () => {
    if (!comment.trim()) { setShowCommentError(true); return; }
    onComment(item.id, comment.trim());
    onClose();
  };

  return (
    <div className="modal-overlay" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 3000, padding: 16 }}>
      <Card style={{ width: "100%", maxWidth: bills.length ? 960 : 420, maxHeight: "92vh", overflowY: "auto" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
        {bills.length > 0 && (
          <div style={{ flex: "1 1 360px", minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>🧾 Invoice{bills.length > 1 ? `s (${bills.length})` : ""}</h3>
              <Button small variant="outline" onClick={() => downloadAttachment(item, billIdx)}>⬇️ Download</Button>
            </div>
            {bills.length > 1 && (
              <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
                {bills.map((b, i) => (
                  <button key={i} onClick={() => { setBillIdx(i); setZoom(false); }}
                    style={{ padding: "5px 14px", borderRadius: 20, border: "none", cursor: "pointer", fontWeight: 600, fontSize: 12,
                      background: billIdx === i ? "linear-gradient(135deg,#8A6800,#D4A017)" : "var(--hover-bg)",
                      color: billIdx === i ? "#0A0A0A" : "var(--text-muted)" }}>
                    {b.data?.startsWith("data:image") ? "🖼️" : "📄"} Bill {i + 1}
                  </button>
                ))}
              </div>
            )}
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, background: "var(--input-bg)", padding: 8, overflow: "auto", maxHeight: "62vh", textAlign: "center" }}>
              {billIsImg && (
                <img src={bill.data} alt={`bill ${billIdx + 1}`} onClick={() => setZoom(z => !z)}
                  title={zoom ? "Click to fit" : "Click to zoom"}
                  style={{ maxWidth: zoom ? "none" : "100%", width: zoom ? "170%" : "auto", borderRadius: 6, cursor: zoom ? "zoom-out" : "zoom-in" }} />
              )}
              {billIsPdf && <iframe src={bill.data} title={`review-bill-${billIdx + 1}`} style={{ width: "100%", height: "58vh", border: "none", borderRadius: 6 }} />}
              {!billIsImg && !billIsPdf && <p style={{ color: "var(--text-muted)", fontSize: 13 }}>Preview not available for this file type.</p>}
            </div>
            {billIsImg && <div style={{ fontSize: 11, color: "var(--text-light)", marginTop: 6, textAlign: "center" }}>Tap the image to zoom in / out</div>}
          </div>
        )}
        <div style={{ flex: "1 1 340px", minWidth: 0, maxWidth: bills.length ? 440 : "100%" }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 700 }}>Review {type === "expense" ? "Expense" : "Fund Request"}{entryNo ? <span style={{ marginLeft: 8, fontSize: 13, color: "#D4A017" }}>#{entryNo}</span> : null}</h3>
        <div style={{ background: "var(--input-bg)", padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 13, color: "var(--text-main)" }}>
          <strong>Engineer:</strong> {item.engineerName}<br />
          <strong>Reason:</strong> {item.reason || item.description}<br />
          <strong>Original Amount:</strong> <span style={{ color: "#D4A017", fontWeight: 700 }}>{fmt(item.amount)}</span>
        </div>
        <Field label="Request Date"><input type="date" value={date} onChange={e => setDate(e.target.value)} style={inputStyle} /></Field>
        {dateChanged && (
          <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, padding: "10px 12px", marginBottom: 14, fontSize: 13 }}>
            <span style={{ color: "#92400E", fontWeight: 600 }}>⚠️ Date edited:</span> <span style={{ color: "#78350F" }}>{item.date} → {date}</span>
          </div>
        )}
        <Field label="Approved Amount (₹)"><input type="number" value={amount} onChange={e => setAmount(e.target.value)} style={inputStyle} /></Field>
        {amountChanged && (
          <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, padding: "10px 12px", marginBottom: 14, fontSize: 13 }}>
            <span style={{ color: "#92400E", fontWeight: 600 }}>⚠️ Amount edited:</span> <span style={{ color: "#78350F" }}>{fmt(item.amount)} → {fmt(parseFloat(amount) || 0)}</span>
          </div>
        )}
        {isFund && (
          <Field label="Transferred From *">
            <select value={from} onChange={e => { setFrom(e.target.value); setShowFromError(false); }}
              style={{ ...inputStyle, ...(showFromError && !finalFrom ? { border: "1.5px solid #EF4444" } : {}) }}>
              <option value="">Select who transferred...</option>
              {FUND_SOURCES.map(n => <option key={n} value={n}>{n}</option>)}
              <option value="Other">Other</option>
            </select>
          </Field>
        )}
        {isFund && from === "Other" && (
          <Field label="Name *">
            <input value={otherName} onChange={e => { setOtherName(e.target.value); setShowFromError(false); }} placeholder="Enter name" style={inputStyle} />
          </Field>
        )}
        {isFund && showFromError && !finalFrom && (
          <div style={{ color: "#EF4444", fontSize: 12, margin: "-6px 0 14px" }}>⚠️ Select who transferred the money before approving.</div>
        )}
        {item.customer !== undefined && (
          <Field label="Customer">
            <CustomerDropdown value={customer} onChange={setCustomer} customers={customers} />
          </Field>
        )}
        {customerChanged && (
          <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, padding: "10px 12px", marginBottom: 14, fontSize: 13 }}>
            <span style={{ color: "#92400E", fontWeight: 600 }}>⚠️ Customer edited:</span> <span style={{ color: "#78350F" }}>{item.customer || "(none)"} → {customer || "(none)"}</span>
          </div>
        )}
        <Field label={`Admin Comment ${changed ? "(required)" : "(optional)"}`}>
          <textarea
            value={comment}
            onChange={e => { setComment(e.target.value); if (showCommentError) setShowCommentError(false); }}
            placeholder="Add a note or reason..."
            rows={3}
            style={{ ...inputStyle, resize: "vertical", ...(showCommentError ? { border: "1.5px solid #EF4444" } : {}) }}
          />
          {showCommentError && <div style={{ color: "#EF4444", fontSize: 12, marginTop: 4 }}>⚠️ Please add a comment first.</div>}
        </Field>
        <Button onClick={handleCommentOnly} variant="outline" style={{ width: "100%", marginBottom: 10 }}>💬 Comment</Button>
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <Button onClick={onClose} variant="ghost" style={{ flex: 1, border: "1px solid var(--border)" }}>Cancel</Button>
          <Button onClick={() => { onReject(item.id, comment); onClose(); }} variant="danger" style={{ flex: 1 }}>Reject</Button>
          <Button onClick={handleApprove} variant="success" style={{ flex: 1 }}>Approve</Button>
        </div>
        </div>
        </div>
      </Card>
    </div>
  );
}

function FundRequestForm({ user, onSubmit, onClose, customers }) {
  const [breakdown, setBreakdown] = useState({});
  const [reason, setReason] = useState("");
  const [customer, setCustomer] = useState("");
  const [date, setDate] = useState(today());

  const handleAmountChange = (catId, val) => {
    setBreakdown(prev => ({ ...prev, [catId]: parseFloat(val) || 0 }));
  };

  const totalAmount = CATEGORIES.reduce((sum, cat) => sum + (breakdown[cat.id] || 0), 0);

  const submit = () => {
    if (totalAmount <= 0 || !reason || !customer || !date) return;
    const breakdownText = CATEGORIES.map(c => breakdown[c.id] ? `${c.label}: ${fmt(breakdown[c.id])}` : null).filter(Boolean).join(", ");

    onSubmit({
      id: uid(), engineerId: user.id, engineerName: user.name,
      amount: totalAmount, reason: `${reason} (${breakdownText})`,
      breakdown, category: "multiple", customer,
      status: "pending", date, createdAt: Date.now(), type: "fund_request"
    });
    onClose();
  };

  return (
    <div className="modal-overlay" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}>
      <Card style={{ width: "100%", maxWidth: 460, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>💰 Request Funds</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "var(--text-light)" }}>✕</button>
        </div>
        
        <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="Customer *">
            <CustomerDropdown value={customer} onChange={setCustomer} customers={customers} />
          </Field>
          <Field label="Date *">
            <input type="date" value={date} onChange={e => setDate(e.target.value)} style={inputStyle} />
          </Field>
        </div>

        <div style={{ background: "var(--input-bg)", padding: 16, borderRadius: 12, marginBottom: 14 }}>
          <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", marginBottom: 10, textTransform: "uppercase" }}>Expense Breakdown</label>
          <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {CATEGORIES.map(c => (
              <div key={c.id}>
                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, marginBottom: 4, color: "var(--text-main)" }}>{c.icon} {c.label}</label>
                <input type="number" placeholder="0.00" value={breakdown[c.id] || ""} onChange={e => handleAmountChange(c.id, e.target.value)} style={inputStyle} />
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px dashed var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>Total Amount:</span>
            <span style={{ fontWeight: 800, fontSize: 18, color: "#D4A017" }}>{fmt(totalAmount)}</span>
          </div>
        </div>

        <Field label="Reason / Trip Details">
          <textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Describe the purpose of this request..." rows={2} style={{ ...inputStyle, resize: "vertical" }} />
        </Field>
        
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <Button onClick={onClose} variant="ghost" style={{ flex: 1, border: "1px solid var(--border)" }}>Cancel</Button>
          <Button onClick={submit} disabled={totalAmount <= 0 || !reason || !customer || !date} style={{ flex: 1 }}>Submit Request</Button>
        </div>
      </Card>
    </div>
  );
}

const MAX_BILLS = 5;

function ExpenseForm({ user, availableBalance, onSubmit, onClose, editItem, customers }) {
  const [amount, setAmount] = useState(editItem?.amount || "");
  const [category, setCategory] = useState(editItem?.category || "travel");
  const [description, setDescription] = useState(editItem?.description || "");
  const [date, setDate] = useState(editItem?.date || today());
  const [customer, setCustomer] = useState(editItem?.customer || "");
  const fileRef = useRef();

  // Normalise legacy single-attachment into the new multi-attachment array
  const initAttachments = () => {
    if (editItem?.attachments) return editItem.attachments;
    if (editItem?.attachment) return [{ data: editItem.attachment, name: editItem.attachName || "bill" }];
    return [];
  };
  const [attachments, setAttachments] = useState(initAttachments);
  const [dragOver, setDragOver] = useState(false);

  const processFile = async (file) => {
    if (!file) return null;
    let data;
    if (file.type.startsWith("image/")) {
      data = await compressImage(file);
    } else {
      data = await fileToBase64(file);
    }
    return { data, name: file.name };
  };

  const addFiles = async (files) => {
    const remaining = MAX_BILLS - attachments.length;
    if (remaining <= 0) return;
    const toProcess = Array.from(files).slice(0, remaining);
    const processed = await Promise.all(toProcess.map(processFile));
    setAttachments(prev => [...prev, ...processed.filter(Boolean)]);
  };

  const removeAttachment = (idx) => {
    setAttachments(prev => prev.filter((_, i) => i !== idx));
  };

  const submit = () => {
    if (!amount || !description || attachments.length === 0 || !customer) return;
    // When an engineer edits a pending expense, record what changed in the log
    let editLog = editItem?.editLog || [];
    if (editItem) {
      const newAmt = parseFloat(amount);
      const changes = [];
      if (newAmt !== editItem.amount) changes.push("amount");
      if (customer !== (editItem.customer || "")) changes.push("customer");
      if (date !== editItem.date) changes.push("date");
      if (description !== editItem.description) changes.push("description");
      if (category !== editItem.category) changes.push("category");
      const oldCount = editItem.attachments?.length ?? (editItem.attachment ? 1 : 0);
      if (attachments.length !== oldCount) changes.push("bills");
      if (changes.length) {
        editLog = [...editLog, {
          type: "engineer_edit", date: today(), by: "engineer",
          before: editItem.amount, after: newAmt,
          comment: `Edited by engineer (${changes.join(", ")})`,
        }];
      }
    }
    // Keep legacy fields populated with first attachment for backward compat
    onSubmit({
      id: editItem?.id || uid(), engineerId: user.id, engineerName: user.name,
      amount: parseFloat(amount), category, description, date,
      attachments,                        // new multi-bill array
      attachment: attachments[0]?.data,   // legacy compat
      attachName: attachments[0]?.name,   // legacy compat
      customer, type: "expense", status: "pending",
      createdAt: editItem?.createdAt || Date.now(), editLog,
      ...(editItem?.submitted ? { submitted: true, submittedAt: editItem.submittedAt || null, submittedBy: editItem.submittedBy || "" } : {}),
    });
    onClose();
  };

  // Note: bills can be submitted even if the amount exceeds the available balance.
  // "over" is now purely informational (shows a warning) and no longer blocks submission.
  const over = parseFloat(amount) > availableBalance;
  const canAddMore = attachments.length < MAX_BILLS;

  return (
    <div className="modal-overlay" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16, overflowY: "auto" }}>
      <Card style={{ width: "100%", maxWidth: 500, margin: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{editItem ? "✏️ Edit Expense" : "🧾 Add Expense"}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "var(--text-light)" }}>✕</button>
        </div>
        <div style={{ background: "rgba(59, 130, 246, 0.1)", borderRadius: 10, padding: "10px 14px", marginBottom: 16, fontSize: 13, border: "1px solid rgba(59, 130, 246, 0.2)" }}>
          Available Balance: <strong style={{ color: "#D4A017" }}>{fmt(availableBalance)}</strong>
        </div>
        <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="Category">
            <select value={category} onChange={e => setCategory(e.target.value)} style={inputStyle}>
              {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
            </select>
          </Field>
          <Field label="Date"><input type="date" value={date} onChange={e => setDate(e.target.value)} style={inputStyle} /></Field>
        </div>
        <Field label="Customer *">
          <CustomerDropdown value={customer} onChange={setCustomer} customers={customers} />
        </Field>
        <Field label="Amount (₹)">
          <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" style={{ ...inputStyle, borderColor: over ? "#EF4444" : undefined }} />
          {over && <span style={{ color: "#EF4444", fontSize: 12 }}>⚠ Exceeds available balance</span>}
        </Field>
        <Field label="Description">
          <input value={description} onChange={e => setDescription(e.target.value)} placeholder="What was this expense for?" style={inputStyle} />
        </Field>

        {/* ── MULTI-BILL ATTACHMENT ── */}
        <Field label={`Bills / Receipts (${attachments.length}/${MAX_BILLS}) — at least 1 required`}>
          {/* Existing attachments */}
          {attachments.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 8 }}>
              {attachments.map((att, idx) => (
                <div key={idx} style={{
                  display: "flex", alignItems: "center", gap: 10,
                  background: "rgba(16,185,129,0.07)", border: "1px solid rgba(16,185,129,0.25)",
                  borderRadius: 8, padding: "8px 12px",
                }}>
                  <span style={{ fontSize: 16 }}>{att.data?.startsWith("data:image") ? "🖼️" : "📄"}</span>
                  <span style={{ flex: 1, fontSize: 12, color: "#10B981", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    Bill {idx + 1}: {att.name}
                  </span>
                  <button
                    onClick={() => removeAttachment(idx)}
                    style={{ background: "rgba(239,68,68,0.12)", border: "none", borderRadius: 6, padding: "3px 8px", cursor: "pointer", color: "#EF4444", fontSize: 13, fontWeight: 700 }}
                  >✕</button>
                </div>
              ))}
            </div>
          )}

          {/* Drop zone — only shown if under limit */}
          {canAddMore && (
            <div
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={async e => { e.preventDefault(); setDragOver(false); await addFiles(e.dataTransfer.files); }}
              onClick={() => fileRef.current.click()}
              style={{
                border: `2px dashed ${dragOver ? "#D4A017" : attachments.length === 0 ? "#EF444488" : "var(--border)"}`,
                borderRadius: 10, padding: "14px", textAlign: "center",
                cursor: "pointer", transition: "all 0.2s",
                background: dragOver ? "rgba(212,160,23,0.06)" : "var(--input-bg)",
              }}
            >
              <span style={{ fontSize: 22 }}>📷</span><br />
              <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                {attachments.length === 0
                  ? "Tap or drag to upload first bill"
                  : `Add another bill (${MAX_BILLS - attachments.length} more allowed)`}
              </span><br />
              <span style={{ fontSize: 11, color: "var(--text-light)" }}>JPG, PNG or PDF · max {MAX_BILLS} bills</span>
            </div>
          )}
          {!canAddMore && (
            <div style={{ fontSize: 12, color: "#D4A017", textAlign: "center", padding: "8px 0" }}>
              ✅ Maximum {MAX_BILLS} bills attached
            </div>
          )}
          <input ref={fileRef} type="file" accept="image/*,.pdf" multiple style={{ display: "none" }} onChange={async e => { await addFiles(e.target.files); e.target.value = ""; }} />
        </Field>

        {attachments.length === 0 && (
          <p style={{ color: "#EF4444", fontSize: 12, margin: "-8px 0 8px" }}>⚠ At least one bill/receipt is required</p>
        )}

        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <Button onClick={onClose} variant="ghost" style={{ flex: 1, border: "1px solid var(--border)" }}>Cancel</Button>
          <Button onClick={submit} disabled={!amount || !description || attachments.length === 0 || !customer} style={{ flex: 1 }}>
            {editItem ? "Update Expense" : "Submit Expense"}
          </Button>
        </div>
      </Card>
    </div>
  );
}

function CommentModal({ item, onSave, onClose }) {
  const [text, setText] = useState("");
  const [err, setErr] = useState(false);
  const save = () => {
    if (!text.trim()) { setErr(true); return; }
    onSave(item.id, text.trim());
    onClose();
  };
  return (
    <div className="modal-overlay" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 3000, padding: 16 }}>
      <Card style={{ width: "100%", maxWidth: 420 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 700 }}>💬 Comment</h3>
        <div style={{ background: "var(--input-bg)", padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 13, color: "var(--text-main)" }}>
          <strong>{item.description}</strong> · <span style={{ color: "#D4A017", fontWeight: 700 }}>{fmt(item.amount)}</span>
        </div>
        <Field label="Your comment">
          <textarea
            value={text}
            onChange={e => { setText(e.target.value); if (err) setErr(false); }}
            placeholder="Add a note for the admin..."
            rows={3}
            style={{ ...inputStyle, resize: "vertical", ...(err ? { border: "1.5px solid #EF4444" } : {}) }}
          />
          {err && <div style={{ color: "#EF4444", fontSize: 12, marginTop: 4 }}>⚠️ Please type a comment.</div>}
        </Field>
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <Button onClick={onClose} variant="ghost" style={{ flex: 1, border: "1px solid var(--border)" }}>Cancel</Button>
          <Button onClick={save} style={{ flex: 1 }}>Comment</Button>
        </div>
      </Card>
    </div>
  );
}

function ConfirmDeleteModal({ item, itemType, onConfirm, onClose }) {
  const label = itemType === "request" ? (item.source === "direct" ? `received fund of ${fmt(item.amount)}` : `fund request of ${fmt(item.amount)}`) : itemType === "received" ? `received fund of ${fmt(item.amount)}` : `expense "${item.description}" (${fmt(item.amount)})`;
  return (
    <div className="modal-overlay" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 3000, padding: 16 }}>
      <Card style={{ width: "100%", maxWidth: 360 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 700 }}>🗑️ Delete</h3>
        <p style={{ fontSize: 14, color: "var(--text-muted)", margin: "0 0 20px" }}>Are you sure you want to delete the {label} by <strong>{item.engineerName || "Admin"}</strong>? This cannot be undone.</p>
        <div style={{ display: "flex", gap: 10 }}>
          <Button onClick={onClose} variant="ghost" style={{ flex: 1, border: "1px solid var(--border)" }}>Cancel</Button>
          <Button onClick={() => { onConfirm(item.id); onClose(); }} variant="danger" style={{ flex: 1 }}>Delete</Button>
        </div>
      </Card>
    </div>
  );
}

function ExpenseList({ expenses, onEdit, onComment, onViewAttachment, onReview, onDelete, onToggleSubmitted, isAdmin, filter, isReadOnly, sortBy = "date", selectedIds, onToggleSelect, entryNos }) {
  const cat = (id) => CATEGORIES.find(c => c.id === id) || CATEGORIES[3];
  
  const filtered = filterExpenses(expenses, filter, isAdmin)
    .sort((a, b) => {
      if (sortBy === "submitted") return (b.createdAt || 0) - (a.createdAt || 0);
      const dateDiff = new Date(b.date || 0) - new Date(a.date || 0);
      return dateDiff !== 0 ? dateDiff : (b.createdAt || 0) - (a.createdAt || 0);
    });

  if (!filtered.length) return <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-light)", fontSize: 14 }}>No expenses found.</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {filtered.map(exp => {
        const c = cat(exp.category);
        const hasEditLog = exp.editLog && exp.editLog.length > 0;
        const amountWasEdited = hasEditLog && exp.editLog.some(entry => parseFloat(entry.before) !== parseFloat(entry.after) || (entry.customerBefore !== undefined && entry.customerBefore !== entry.customerAfter));
        return (
          <div key={exp.id} className="item-card" style={{ padding: "14px 16px", background: exp.submitted ? "rgba(34,197,94,0.07)" : "var(--input-bg)", borderRadius: 12, border: exp.submitted ? "1px solid rgba(34,197,94,0.55)" : "1px solid var(--border)", boxShadow: exp.submitted ? "inset 4px 0 0 #22C55E" : "none" }}>
            <div className="item-row" style={{ display: "flex", alignItems: "center", gap: 14 }}>
              {onToggleSelect && (
                <input type="checkbox" aria-label="Select expense" checked={selectedIds?.includes(exp.id) || false}
                  title="Select for ZIP download"
                  onChange={() => onToggleSelect(exp.id)}
                  style={{ width: 18, height: 18, accentColor: "#D4A017", cursor: "pointer", flexShrink: 0 }} />
              )}
              <div className="item-ico" style={{ width: 40, height: 40, borderRadius: 10, background: c.color + "20", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>{c.icon}</div>
              <div className="item-main" style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2, flexWrap: "wrap" }}>
                  {entryNos?.[exp.id] && <span title="Entry no. (in order of submission)" style={{ fontSize: 11, fontWeight: 800, color: "#D4A017", background: "rgba(212,160,23,0.15)", border: "1px solid rgba(212,160,23,0.45)", padding: "1px 8px", borderRadius: 8 }}>#{entryNos[exp.id]}</span>}
                  <span style={{ fontWeight: 600, fontSize: 14, color: "var(--text-main)" }}>{exp.description}</span>
                  <Badge status={exp.status} />
                  {exp.submitted && <span style={{ fontSize: 10, background: "rgba(34,197,94,0.18)", color: "#4ADE80", padding: "1px 8px", borderRadius: 10, fontWeight: 700, border: "1px solid rgba(34,197,94,0.45)" }}>✔ SUBMITTED</span>}
                  {amountWasEdited && <span style={{ fontSize: 10, background: "#FEF3C7", color: "#92400E", padding: "1px 7px", borderRadius: 10, fontWeight: 700 }}>EDITED</span>}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-light)" }}>
                  {c.label} · {exp.date}
                  {exp.customer && <> · <span style={{ color: "#7C3AED", fontWeight: 600 }}>👥 {exp.customer}</span></>}
                  {isAdmin && <> · <span style={{ color: "var(--text-muted)" }}>{exp.engineerName}</span></>}
                </div>
              </div>
              <div className="item-side" style={{ textAlign: "right", flexShrink: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: "#EF4444" }}>-{fmt(exp.amount)}</div>
                <div className="item-actions" style={{ display: "flex", gap: 4, justifyContent: "flex-end", marginTop: 4, flexWrap: "wrap" }}>
                  {(exp.attachments?.length > 0 || exp.attachment) && (
                    <Button small variant="outline" onClick={() => onViewAttachment(exp)}>
                      📎 {exp.attachments?.length > 1 ? `Bills (${exp.attachments.length})` : "Bill"}
                    </Button>
                  )}
                  {isAdmin && (exp.attachments?.length > 0 || exp.attachment) && (
                    <Button small variant="ghost" onClick={() => downloadAttachment(exp, 0)}>⬇️</Button>
                  )}
                  
                  {!isReadOnly && isAdmin && onToggleSubmitted && (
                    <Button small variant={exp.submitted ? "success" : "outline"} onClick={() => onToggleSubmitted(exp)}
                      style={exp.submitted ? { border: "1.5px solid #22C55E" } : undefined}>
                      {exp.submitted ? "✔ Submitted" : "☐ Submitted"}
                    </Button>
                  )}
                  {!isReadOnly && !isAdmin && onComment && <Button small variant="ghost" onClick={() => onComment(exp)}>💬 Comment</Button>}
                  {!isReadOnly && !isAdmin && exp.status === "pending" && <Button small variant="outline" onClick={() => onEdit(exp)}>Edit</Button>}
                  {!isReadOnly && isAdmin && exp.status !== "rejected" && <Button small variant="primary" onClick={() => onReview(exp)}>{exp.status === "approved" ? "Edit" : "Review"}</Button>}
                  {!isReadOnly && isAdmin && <Button small variant="danger" onClick={() => onDelete(exp)}>🗑️</Button>}
                </div>
              </div>
            </div>
            {hasEditLog && (
              <div style={{ marginTop: 10, borderTop: "1px solid var(--border)", paddingTop: 10 }}>
                {exp.editLog.map((entry, i) => (
                  entry.type === "comment" ? (
                    <div key={i} style={{ fontSize: 12, color: "#1E3A8A", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 6, padding: "6px 10px", marginBottom: 4 }}>
                      💬 <strong>{entry.by === "engineer" ? "Engineer comment" : "Admin comment"}</strong> · {entry.date}: {entry.comment}
                    </div>
                  ) : (
                  <div key={i} style={{ fontSize: 12, color: "#78350F", background: "#FFFBEB", borderRadius: 6, padding: "6px 10px", marginBottom: 4, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                    <span>📝 <strong>{entry.date}</strong></span>
                    <span>{fmt(entry.before)} → <strong>{fmt(entry.after)}</strong></span>
                    {entry.customerBefore !== undefined && entry.customerBefore !== entry.customerAfter && (
                      <span>Customer: {entry.customerBefore || "(none)"} → <strong>{entry.customerAfter || "(none)"}</strong></span>
                    )}
                    {entry.dateBefore !== undefined && entry.dateBefore !== entry.dateAfter && (
                      <span>Date: {entry.dateBefore || "(none)"} → <strong>{entry.dateAfter || "(none)"}</strong></span>
                    )}
                    {entry.comment && <span style={{ color: "#92400E" }}>"{entry.comment}"</span>}
                  </div>
                  )
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Engineer records money the admin sent WITHOUT a fund request. It is stored in the same
// "requests" collection (status approved, source "direct") and it is added to the engineer's
// ledger and the admin's Distributed total only after the admin clicks Verify.
function DirectFundForm({ user, onSubmit, onClose }) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const [from, setFrom] = useState("");          // "Mubashir" | "Boban" | "Other"
  const [otherName, setOtherName] = useState("");
  const [err, setErr] = useState(false);

  const submit = () => {
    const amt = parseFloat(amount);
    const receivedFrom = from === "Other" ? otherName.trim() : from;
    if (!amt || amt <= 0 || !date || !receivedFrom) { setErr(true); return; }
    onSubmit({
      id: uid(), engineerId: user.id, engineerName: user.name,
      receivedFrom,
      amount: amt, reason: note.trim() || `Fund received directly from ${receivedFrom} (no request)`,
      breakdown: {}, category: "multiple", customer: "",
      status: "approved", source: "direct", verified: false,
      date, createdAt: Date.now(), type: "direct_fund",
    });
    onClose();
  };

  return (
    <div className="modal-overlay" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}>
      <Card style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>💵 Add Received Fund</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "var(--text-light)" }}>✕</button>
        </div>
        <p style={{ margin: "0 0 16px", fontSize: 12, color: "var(--text-muted)" }}>
          Use this when the admin sent you money without a fund request. It is added to your balance and ledger once the admin verifies it.
        </p>
        <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="Amount (₹) *">
            <input type="number" value={amount} onChange={e => { setAmount(e.target.value); setErr(false); }} placeholder="0.00" style={inputStyle} />
          </Field>
          <Field label="Date received *">
            <input type="date" value={date} max={today()} onChange={e => { setDate(e.target.value); setErr(false); }} style={inputStyle} />
          </Field>
        </div>
        <Field label="Received From *">
          <select value={from} onChange={e => { setFrom(e.target.value); setErr(false); }} style={inputStyle}>
            <option value="">Select...</option>
            {FUND_SOURCES.map(n => <option key={n} value={n}>{n}</option>)}
            <option value="Other">Other</option>
          </select>
        </Field>
        {from === "Other" && (
          <Field label="Name *">
            <input value={otherName} onChange={e => { setOtherName(e.target.value); setErr(false); }} placeholder="Enter name" style={inputStyle} />
          </Field>
        )}
        <Field label="Note (optional)">
          <input value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. UPI / cash / purpose" style={inputStyle} />
        </Field>
        {err && <div style={{ color: "#EF4444", fontSize: 12, marginBottom: 8 }}>⚠️ Enter an amount greater than 0, a date{from === "Other" ? " and the name" : " and who it was received from"}.</div>}
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <Button onClick={onClose} variant="ghost" style={{ flex: 1, border: "1px solid var(--border)" }}>Cancel</Button>
          <Button onClick={submit} style={{ flex: 1 }}>Add Fund</Button>
        </div>
      </Card>
    </div>
  );
}

function RequestList({ requests, isAdmin, engineerId, filter, onReview, onDelete, onVerify, isReadOnly }) {
  const filtered = requests
    .filter(r => {
      if (!isAdmin && r.engineerId !== engineerId) return false;
      if (!isAdmin && r.source === "direct") return false; // engineers see these in their Received Fund tab
      if (!inRange(r.date, filter.dateRange || { mode: "all" })) return false;
      if (filter.status !== "all" && effStatus(r) !== filter.status) return false;
      if (isAdmin && filter.engineer && r.engineerId !== filter.engineer) return false;
      return true;
    })
    .sort((a, b) => {
      const dateDiff = new Date(b.date || 0) - new Date(a.date || 0);
      return dateDiff !== 0 ? dateDiff : (b.createdAt || 0) - (a.createdAt || 0);
    });

  if (!filtered.length) return <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-light)", fontSize: 14 }}>No requests found.</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {filtered.map(req => {
        const c = CATEGORIES.find(c => c.id === req.category) || CATEGORIES[3];
        const hasEditLog = req.editLog && req.editLog.length > 0;
        
        const originalAmt = hasEditLog && req.editLog[0].before !== undefined ? req.editLog[0].before : req.amount;
        const isEditedAmt = parseFloat(originalAmt) !== parseFloat(req.amount);
        const wasCustomerEdited = hasEditLog && req.editLog.some(entry => entry.customerBefore !== undefined && entry.customerBefore !== entry.customerAfter);
        const wasEdited = isEditedAmt || wasCustomerEdited;

        return (
          <div key={req.id} style={{ padding: "14px 16px", background: "var(--input-bg)", borderRadius: 12, border: "1px solid var(--border)" }}>
            <div className="item-row" style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: "rgba(59, 130, 246, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>{req.category === "multiple" ? "💸" : c.icon}</div>
              <div style={{ flex: 1 }}>
                
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                  {isEditedAmt ? (
                    <div style={{ display: "flex", gap: 8, alignItems: "center", background: "rgba(16, 185, 129, 0.1)", padding: "4px 8px", borderRadius: 6, border: "1px dashed #34D399" }}>
                      <span style={{ fontSize: 12, color: "var(--text-muted)", textDecoration: "line-through" }}>Requested: {fmt(originalAmt)}</span>
                      <span style={{ fontWeight: 800, fontSize: 15, color: "#10B981" }}>Approved: {fmt(req.amount)}</span>
                    </div>
                  ) : (
                    <span style={{ fontWeight: 700, fontSize: 15, color: "#D4A017" }}>{fmt(req.amount)}</span>
                  )}
                  {req.source === "direct" ? (
                    <>
                      <span style={{ fontSize: 10, background: "#DBEAFE", color: "#1E40AF", padding: "1px 7px", borderRadius: 10, fontWeight: 700 }}>💵 DIRECT FUND</span>
                      {req.status === "rejected"
                        ? <Badge status="rejected" />
                        : req.verified
                          ? <span style={{ fontSize: 10, background: "#D1FAE5", color: "#065F46", padding: "1px 7px", borderRadius: 10, fontWeight: 700 }}>✔ VERIFIED</span>
                          : <span style={{ fontSize: 10, background: "#FEF3C7", color: "#92400E", padding: "1px 7px", borderRadius: 10, fontWeight: 700 }}>⏳ UNVERIFIED</span>}
                    </>
                  ) : <Badge status={req.status} />}
                  {wasEdited && <span style={{ fontSize: 10, background: "#FEF3C7", color: "#92400E", padding: "1px 7px", borderRadius: 10, fontWeight: 700 }}>EDITED</span>}
                </div>
                
                <div style={{ fontSize: 13, color: "var(--text-muted)" }}>{req.reason}</div>
                {req.customer && <div style={{ fontSize: 12, color: "#7C3AED", fontWeight: 600, marginTop: 2 }}>👥 {req.customer}</div>}
                {req.receivedFrom && (req.source === "direct" || req.status === "approved") && <div style={{ fontSize: 12, color: "#7C3AED", fontWeight: 600, marginTop: 2 }}>👤 {req.source === "direct" ? "Received from" : "Transferred from"}: {req.receivedFrom}</div>}
                {isAdmin && <div style={{ fontSize: 12, color: "var(--text-light)", marginTop: 2 }}>By: {req.engineerName} · {req.date}</div>}
                {(() => {
                  const last = hasEditLog ? [...req.editLog].reverse().find(e => e.comment) : null;
                  return last ? (
                    <div style={{ marginTop: 6, fontSize: 12, color: "#92400E", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 6, padding: "5px 10px", display: "inline-block", textAlign: "left" }}>
                      💬 <strong>Admin comment:</strong> {last.comment}
                    </div>
                  ) : null;
                })()}
              </div>
              <div className="item-side item-actions" style={{ flexShrink: 0, display: "flex", gap: 6 }}>
                {!isReadOnly && isAdmin && req.source === "direct" && req.status !== "rejected" && !req.verified && onVerify && <Button small variant="success" onClick={() => onVerify(req)}>✔ Verify</Button>}
                {!isReadOnly && isAdmin && req.status !== "rejected" && <Button small variant="primary" onClick={() => onReview(req)}>{req.status === "approved" ? "Edit" : "Review"}</Button>}
                {!isReadOnly && isAdmin && <Button small variant="danger" onClick={() => onDelete(req)}>🗑️</Button>}
              </div>
            </div>
            {hasEditLog && (
              <div style={{ marginTop: 10, borderTop: "1px solid var(--border)", paddingTop: 10 }}>
                {req.editLog.map((entry, i) => (
                  entry.type === "comment" ? (
                    <div key={i} style={{ fontSize: 12, color: "#1E3A8A", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 6, padding: "6px 10px", marginBottom: 4 }}>
                      💬 <strong>{entry.by === "engineer" ? "Engineer comment" : "Admin comment"}</strong> · {entry.date}: {entry.comment}
                    </div>
                  ) : (
                  <div key={i} style={{ fontSize: 12, color: "#78350F", background: "#FFFBEB", borderRadius: 6, padding: "6px 10px", marginBottom: 4, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                    <span>📝 <strong>{entry.date}</strong></span>
                    <span>{fmt(entry.before)} → <strong>{fmt(entry.after)}</strong></span>
                    {entry.customerBefore !== undefined && entry.customerBefore !== entry.customerAfter && (
                      <span>Customer: {entry.customerBefore || "(none)"} → <strong>{entry.customerAfter || "(none)"}</strong></span>
                    )}
                    {entry.dateBefore !== undefined && entry.dateBefore !== entry.dateAfter && (
                      <span>Date: {entry.dateBefore || "(none)"} → <strong>{entry.dateAfter || "(none)"}</strong></span>
                    )}
                    {entry.comment && <span style={{ color: "#92400E" }}>"{entry.comment}"</span>}
                  </div>
                  )
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ReceivedFundList({ funds, onEdit, onDelete, filter, isReadOnly }) {
  const filtered = funds
    .filter(f => inRange(f.date, filter.dateRange || { mode: "all" }))
    .sort((a, b) => {
      const dateDiff = new Date(a.date || 0) - new Date(b.date || 0);
      return dateDiff !== 0 ? dateDiff : (a.createdAt || 0) - (b.createdAt || 0);
    });

  if (!filtered.length) return <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-light)", fontSize: 14 }}>No received funds found.</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {filtered.map(f => (
        <div key={f.id} className="item-row" style={{ padding: "14px 16px", background: "var(--input-bg)", borderRadius: 12, border: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: "rgba(16, 185, 129, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>💵</div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3, flexWrap: "wrap" }}>
              <span style={{ fontWeight: 700, fontSize: 15, color: "#10B981" }}>{fmt(f.amount)}</span>
              {f.pfrNo && <span style={{ fontSize: 11, background: "rgba(59, 130, 246, 0.1)", color: "#D4A017", padding: "1px 8px", borderRadius: 10, fontWeight: 700 }}>PFR: {f.pfrNo}</span>}
            </div>
            <div style={{ fontSize: 13, color: "var(--text-main)", fontWeight: 600 }}>{f.purpose}</div>
            <div style={{ fontSize: 12, color: "var(--text-light)", marginTop: 2 }}>
              {f.date}{f.source ? ` · From: ${f.source}` : ""}
              {f.remarks ? <span style={{ marginLeft: 8, color: "var(--text-muted)", fontStyle: "italic" }}>{f.remarks}</span> : null}
            </div>
          </div>
          {!isReadOnly && (
            <div className="item-side item-actions" style={{ display: "flex", gap: 6, flexShrink: 0 }}>
              <Button small variant="outline" onClick={() => onEdit(f)}>✏️ Edit</Button>
              <Button small variant="danger" onClick={() => onDelete(f)}>🗑️</Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function FundSummaryCard({ expenses, requests, receivedFunds, dashFilter }) {
  const mReqs = requests.filter(r => inRange(r.date, dashFilter));
  const mExps = expenses.filter(e => inRange(e.date, dashFilter));
  const mFunds = receivedFunds.filter(f => inRange(f.date, dashFilter));

  const totalReceived = mFunds.reduce((s, f) => s + f.amount, 0);
  const totalDisbursed = mReqs.filter(fundCounts).reduce((s, r) => s + r.amount, 0);
  const totalSubmittedBills = mExps.filter(e => e.status === "approved").reduce((s, e) => s + e.amount, 0);
  const unsubmitted = totalDisbursed - totalSubmittedBills;
  const remainingReceived = totalReceived - totalDisbursed;

  return (
    <Card style={{ marginBottom: 20, background: "linear-gradient(135deg,#0F172A,#1E1B4B)", border: "none", color: "#fff" }}>
      <div className="summary-row" style={{ display: "flex", justifyContent: "space-around", alignItems: "center", flexWrap: "wrap", gap: 16, marginBottom: totalReceived > 0 ? 16 : 0 }}>
        {[
          { label: "Received Fund", value: fmt(totalReceived), color: "#34D399" },
          { label: "Distributed", value: fmt(totalDisbursed), color: "#F59E0B" },
          { label: "Total Submitted Bills", value: fmt(totalSubmittedBills), color: "#EF4444", sub: "approved bills sum" },
          { label: "Pending Bills", value: fmt(Math.max(0, unsubmitted)), color: unsubmitted < 0 ? "#EF4444" : "#FBBF24", sub: "distributed − submitted" },
          { label: "Fund Balance", value: fmt(remainingReceived), color: remainingReceived < 0 ? "#EF4444" : "#D4A017", sub: "received − distributed" },
        ].map((item, i) => (
          <div key={i} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 11, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>{item.label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: item.color }}>{item.value}</div>
            {item.sub && <div style={{ fontSize: 10, color: "#64748B" }}>{item.sub}</div>}
          </div>
        ))}
      </div>
      {totalReceived > 0 && (
        <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: 8, height: 8, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${Math.min(100, (totalDisbursed / totalReceived) * 100)}%`, background: "linear-gradient(90deg,#8A6800,#D4A017)", borderRadius: 8, transition: "width 0.5s" }} />
        </div>
      )}
    </Card>
  );
}

function EngineerGrid({ expenses, requests, dashFilter, engineers, onViewEngineer }) {
  const mReqs = requests.filter(r => inRange(r.date, dashFilter));
  const mExps = expenses.filter(e => inRange(e.date, dashFilter));

  return (
    <div className="eng-grid">
      {engineers.map(eng => {
        const engReqs = mReqs.filter(r => r.engineerId === eng.id);
        const engExps = mExps.filter(e => e.engineerId === eng.id);
        const funds = engReqs.filter(fundCounts).reduce((s, r) => s + r.amount, 0);
        const approvedBills = engExps.filter(e => e.status === "approved").reduce((s, e) => s + e.amount, 0);
        const pendingBills = engExps.filter(e => e.status === "pending").reduce((s, e) => s + e.amount, 0);

        // Carry-over: cumulative balance / reimbursement of ALL months before the selected month
        const showPrev = hasCarryOver(dashFilter);
        const prevBal = carryOverBefore(requests, expenses, eng.id, dashFilter);
        // This month / period on its own: funds − approved bills (negative = reimbursement due)
        const isFiltered = dashFilter?.mode !== "all";
        const monthBal = funds - approvedBills;
        // Closing balance = carry-over from all earlier months + this month's funds − bills
        const bal = prevBal + monthBal;
        return (
          <Card key={eng.id} style={{ padding: 16, cursor: "pointer", transition: "transform 0.15s" }} onClick={() => onViewEngineer(eng)} onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"} onMouseLeave={e => e.currentTarget.style.transform = "none"}>
            <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12 }}>
              <Avatar user={eng} size={36} />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{eng.name}</div>
                <div style={{ fontSize: 11, color: "var(--text-light)" }}>{eng.department}</div>
              </div>
            </div>
            <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "var(--text-muted)" }}>Funds Distributed</span><span style={{ color: "#10B981", fontWeight: 700 }}>{fmt(funds)}</span></div>
              {showPrev && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, textAlign: "left" }}>
                  <span style={{ color: "var(--text-muted)", textAlign: "left", minWidth: 0 }}>
                    {prevBal < 0 ? "Prev. Reimbursement" : "Prev. Balance"}
                  </span>
                  <span style={{ color: prevBal < 0 ? "#EF4444" : "#D4A017", fontWeight: 700, whiteSpace: "nowrap" }}>{fmt(prevBal)}</span>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "var(--text-muted)" }}>Submitted Bills</span><span style={{ color: "#EF4444", fontWeight: 700 }}>{fmt(approvedBills)}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "var(--text-muted)" }}>Pending Bills</span><span style={{ color: "#F59E0B", fontWeight: 700 }}>{fmt(pendingBills)}</span></div>
              {isFiltered && (
                <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 4, borderTop: "1px solid var(--border)" }}>
                  <span style={{ color: "var(--text-main)", fontWeight: 600 }}>{periodWord(dashFilter)} {monthBal < 0 ? "Reimbursement" : "Balance"}</span>
                  <span style={{ color: monthBal < 0 ? "#EF4444" : "#D4A017", fontWeight: 700 }}>{fmt(monthBal)}</span>
                </div>
              )}
              {/* Closing balance: shown unfiltered, or when a month filter adds carry-over (otherwise it equals the line above) */}
              {(!isFiltered || showPrev) && (
                <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 4, borderTop: "1px solid var(--border)" }}>
                  <span style={{ color: "var(--text-main)", fontWeight: 600 }}>{showPrev ? "Closing " : ""}{bal < 0 ? "Reimbursement" : "Balance"}</span>
                  <span style={{ color: bal < 0 ? "#EF4444" : "#D4A017", fontWeight: 700 }}>{fmt(bal)}</span>
                </div>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
// ─── ADMIN SUMMARY (Expenses & Requests tabs): approved + pending totals ─────
// Follows the filters above the list (engineer / customer / date range).
function ApprovedPendingSummary({ items, filterStatus, onStatusClick }) {
  const total = (st) => items.filter(i => i.status === st).reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const count = (st) => items.filter(i => i.status === st).length;
  const tile = (st, label, color) => {
    const active = filterStatus === st;
    return (
      <div onClick={() => onStatusClick(active ? "all" : st)} role="button" tabIndex={0}
        onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onStatusClick(active ? "all" : st); } }}
        style={{ cursor: "pointer", background: active ? color + "1F" : "var(--bg-card)", border: `1.5px solid ${active ? color : "var(--border)"}`, borderRadius: 14, padding: "14px 18px", boxShadow: `inset 4px 0 0 ${color}`, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)" }}>{label} · {count(st)}</div>
        <div style={{ fontSize: 24, fontWeight: 800, color, marginTop: 4 }}>{fmt(total(st))}</div>
      </div>
    );
  };
  return (
    <div className="stat-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12, marginBottom: 16 }}>
      {tile("approved", "Approved", "#10B981")}
      {tile("pending", "Pending", "#F59E0B")}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => { const s = localStorage.getItem("activeUser"); return s ? JSON.parse(s) : null; });
  const [viewingAsEngineer, setViewingAsEngineer] = useState(null); // Admin read-only toggle
  const isReadOnly = viewingAsEngineer !== null;
  const activeUser = viewingAsEngineer || user;
  const isAdmin = user?.role === "admin" && !viewingAsEngineer;

  const handleLogin = (u) => { localStorage.setItem("activeUser", JSON.stringify(u)); setUser(u); setViewingAsEngineer(null); };
  const handleLogout = () => { localStorage.removeItem("activeUser"); setUser(null); setViewingAsEngineer(null); };

  const [expenses, setExpenses] = useState([]);
  const [requests, setRequests] = useState([]);
  const [receivedFunds, setReceivedFunds] = useState([]);
  const [dbUsers, setDbUsers] = useState([]);
  const [customers, setCustomers] = useState([]);
  // Which collections have delivered their first snapshot (so we never show "0" while data is still on its way)
  const [loaded, setLoaded] = useState({ expenses: false, requests: false, receivedFunds: false, users: false, customers: false });
  const markLoaded = (k) => setLoaded(p => (p[k] ? p : { ...p, [k]: true }));
  const [usersRetryKey, setUsersRetryKey] = useState(0); // bump to re-subscribe to users (login "Retry" button)

  const [tab, setTab] = useState("dashboard");
  const [showFundForm, setShowFundForm] = useState(false);
  const [showDirectFundForm, setShowDirectFundForm] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [showReceivedFundModal, setShowReceivedFundModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [editReceivedFund, setEditReceivedFund] = useState(null);
  const [editExpense, setEditExpense] = useState(null);
  const [commentExpense, setCommentExpense] = useState(null);
  const [reviewItem, setReviewItem] = useState(null);
  const [viewAttachment, setViewAttachment] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);
  const [deleteItemType, setDeleteItemType] = useState("expense");

  const [dashFilter, setDashFilter] = useState(newDateFilter);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterEngineer, setFilterEngineer] = useState("");
  const [filterCustomer, setFilterCustomer] = useState("");
  const [selectedExpIds, setSelectedExpIds] = useState([]);   // admin: expenses ticked for ZIP download
  const [zipProgress, setZipProgress] = useState(null);     // null | { done, total }
  const [justDownloadedIds, setJustDownloadedIds] = useState([]);  // unsubmitted expenses just downloaded → offer "Mark as submitted"
  const [expenseSortBy, setExpenseSortBy] = useState("date");
  const [tabDateFilter, setTabDateFilter] = useState(newDateFilter);
  const [rfDateFilter, setRfDateFilter] = useState(newDateFilter);
  const [rfType, setRfType] = useState("all");   // engineer Received Fund tab: all | request | direct

  // ── NOTIFICATIONS ──
  const { toasts, dismissToast, notifHistory, unread, addNotif, clearHistory, markRead, permGranted, stopSound, urgentAlert } = useNotifications(user);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Make sure phones render at device width (otherwise none of the mobile layout applies).
  useEffect(() => {
    let m = document.querySelector('meta[name="viewport"]');
    if (!m) { m = document.createElement("meta"); m.name = "viewport"; document.head.appendChild(m); }
    m.content = "width=device-width, initial-scale=1, viewport-fit=cover";
  }, []);

  // Track previous snapshot states to detect real changes
  const prevExpenses = useRef(null);
  const prevRequests = useRef(null);
  const isFirstLoad = useRef({ expenses: true, requests: true });

  // USERS — the only thing the login screen needs, so it is loaded on its own (fast, small).
  // Everything else (expenses with bill images, requests…) is loaded only AFTER login.
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "users"), snap => {
      const u = snap.docs.map(d => d.data());
      if (u.length === 0) {
        // Brand-new database: create the default users once
        DEFAULT_USERS.forEach(du => setDoc(doc(db, "users", du.id), du));
        setDbUsers(DEFAULT_USERS);
      } else {
        setDbUsers(u);
      }
      markLoaded("users");
    }, (err) => { console.error("Could not load users:", err); });
    return () => unsub();
  }, [usersRetryKey]);

  useEffect(() => {
    if (!user) {
      // logged out → forget the per-user data so the next login shows fresh progress
      setLoaded(p => ({ ...p, expenses: false, requests: false, receivedFunds: false, customers: false }));
      return;
    }
    // Engineers only ever see their own expenses/requests, so only download those.
    // Admins need everything.
    const scoped = (name) => (user?.role === "engineer" && user?.id)
      ? query(collection(db, name), where("engineerId", "==", user.id))
      : collection(db, name);
    const onErr = (k) => (err) => { console.error(`Could not load ${k}:`, err); markLoaded(k); };
    const unsubs = [
      onSnapshot(scoped("expenses"), snap => {
        const data = snap.docs.map(d => d.data());
        if (!isFirstLoad.current.expenses && prevExpenses.current && user) {
          const prevMap = Object.fromEntries((prevExpenses.current || []).map(e => [e.id, e]));
          data.forEach(exp => {
            const prev = prevMap[exp.id];
            if (!prev) {
              if (user.role === "admin") {
                // Swiggy alert for admin
                addNotif({ title: "🧾 New Expense Submitted", body: `${exp.engineerName} submitted ₹${Number(exp.amount).toLocaleString("en-IN")} for ${exp.description || exp.category}`, icon: "🧾", type: "urgent", actionTab: "expenses" });
              }
            } else if (prev.status !== exp.status && exp.engineerId === user.id) {
              if (exp.status === "approved") {
                addNotif({ title: "✅ Expense Approved", body: `Your expense of ₹${Number(exp.amount).toLocaleString("en-IN")} (${exp.description || exp.category}) was approved!`, icon: "✅", type: "success" });
              } else if (exp.status === "rejected") {
                addNotif({ title: "❌ Expense Rejected", body: `Your expense of ₹${Number(exp.amount).toLocaleString("en-IN")} (${exp.description || exp.category}) was rejected.`, icon: "❌", type: "error" });
              }
            }
          });
        }
        isFirstLoad.current.expenses = false;
        prevExpenses.current = data;
        setExpenses(data);
        markLoaded("expenses");
      }, onErr("expenses")),

      onSnapshot(scoped("requests"), snap => {
        const data = snap.docs.map(d => d.data());
        if (!isFirstLoad.current.requests && prevRequests.current && user) {
          const prevMap = Object.fromEntries((prevRequests.current || []).map(r => [r.id, r]));
          data.forEach(req => {
            const prev = prevMap[req.id];
            if (!prev) {
              if (user.role === "admin" && req.source === "direct") {
                addNotif({ title: "💵 Fund Recorded by Engineer", body: `${req.engineerName} added ₹${Number(req.amount).toLocaleString("en-IN")} received directly${req.receivedFrom ? ` from ${req.receivedFrom}` : ""} — please verify`, icon: "💵", type: "urgent", actionTab: "requests" });
              } else if (user.role === "admin") {
                // Swiggy alert for admin
                addNotif({ title: "💰 New Fund Request", body: `${req.engineerName} requested ₹${Number(req.amount).toLocaleString("en-IN")} — ${req.reason}`, icon: "💰", type: "urgent", actionTab: "requests" });
              }
            } else if (req.source === "direct" && !prev.verified && req.verified && req.engineerId === user.id) {
              addNotif({ title: "✔ Fund Verified", body: `Admin verified your received fund of ₹${Number(req.amount).toLocaleString("en-IN")}.`, icon: "✔", type: "success" });
            } else if (prev.status !== req.status && req.engineerId === user.id && req.source !== "direct") {
              if (req.status === "approved") {
                addNotif({ title: "✅ Fund Request Approved", body: `Your request for ₹${Number(req.amount).toLocaleString("en-IN")} was approved!${req.receivedFrom ? ` Transferred by ${req.receivedFrom}.` : ""}`, icon: "✅", type: "success" });
              } else if (req.status === "rejected") {
                addNotif({ title: "❌ Fund Request Rejected", body: `Your request for ₹${Number(req.amount).toLocaleString("en-IN")} — ${req.reason} was rejected.`, icon: "❌", type: "error" });
              }
            }
          });
        }
        isFirstLoad.current.requests = false;
        prevRequests.current = data;
        setRequests(data);
        markLoaded("requests");
      }, onErr("requests")),

      onSnapshot(collection(db, "receivedFunds"), snap => { setReceivedFunds(snap.docs.map(d => d.data())); markLoaded("receivedFunds"); }, onErr("receivedFunds")),
      onSnapshot(collection(db, "customers"), snap => { setCustomers(snap.docs.map(d => d.data())); markLoaded("customers"); }, onErr("customers")),
    ];
    return () => unsubs.forEach(u => u());
  }, [user?.id, user?.role, addNotif]);

  const allUsers = dbUsers.length > 0 ? dbUsers : DEFAULT_USERS;
  const engineers = allUsers.filter(u => u.role === "engineer");

  if (!user) return <><style>{GLOBAL_CSS}</style><Login onLogin={handleLogin} users={dbUsers} usersLoaded={loaded.users} onRetry={() => setUsersRetryKey(k => k + 1)} /></>;

  const stillLoading = Object.entries(loaded).filter(([, v]) => !v).map(([k]) => k);

  const myRequests = requests.filter(r => r.engineerId === activeUser.id);
  const myExpenses = expenses.filter(e => e.engineerId === activeUser.id);

  // Entry No: each engineer's expenses numbered 1, 2, 3… in the order they were submitted (oldest = 1).
  // Same number in the engineer's and the admin's view.
  const entryNos = (() => {
    const map = {};
    const byEng = {};
    expenses.forEach(e => { (byEng[e.engineerId] = byEng[e.engineerId] || []).push(e); });
    const when = (e) => e.createdAt || (e.date ? Date.parse(e.date) : 0) || 0;
    Object.values(byEng).forEach(list => {
      list.sort((a, b) => (when(a) - when(b)) || String(a.id).localeCompare(String(b.id)))
          .forEach((e, i) => { map[e.id] = i + 1; });
    });
    return map;
  })();
  const approvedFunds = myRequests.filter(fundCounts).reduce((s, r) => s + r.amount, 0);
  const approvedExpenses = myExpenses.filter(e => e.status === "approved").reduce((s, e) => s + e.amount, 0);
  // All-time balance — this is the real spendable figure and drives the Add Expense cap.
  const availableBalance = approvedFunds - approvedExpenses;
  // Period-scoped views for the dashboard, driven by the Filter Period control.
  const periodMyRequests = myRequests.filter(r => inRange(r.date, dashFilter));
  const periodMyExpenses = myExpenses.filter(e => inRange(e.date, dashFilter));
  const periodApprovedFunds = periodMyRequests.filter(fundCounts).reduce((s, r) => s + r.amount, 0);
  const periodApprovedExpenses = periodMyExpenses.filter(e => e.status === "approved").reduce((s, e) => s + e.amount, 0);
  const periodNet = periodApprovedFunds - periodApprovedExpenses;                       // this month / period only
  const periodPrevBal = carryOverBefore(requests, expenses, activeUser.id, dashFilter); // earlier months (month filter only)
  const periodClosing = periodPrevBal + periodNet;
  const ledgerFiltered = dashFilter.mode !== "all";
  const ledgerShowPrev = hasCarryOver(dashFilter);

  const allMonths = Array.from(new Set([
    ...expenses.map(e => monthOf(e.date)),
    ...requests.map(r => monthOf(r.date)),
    ...receivedFunds.map(f => monthOf(f.date)),
  ])).filter(Boolean).sort((a, b) => b.localeCompare(a));

  const addRequest = async (req) => await setDoc(doc(db, "requests", req.id), req);
  const addExpense = async (exp) => await setDoc(doc(db, "expenses", exp.id), exp);
  const saveReceivedFund = async (fund) => await setDoc(doc(db, "receivedFunds", fund.id), fund);
  const deleteReceivedFund = async (id) => await deleteDoc(doc(db, "receivedFunds", id));
  const saveUser = async (u) => await setDoc(doc(db, "users", u.id), u);
  const deleteUser = async (id) => await deleteDoc(doc(db, "users", id));
  const saveCustomer = async (c) => await setDoc(doc(db, "customers", c.id), c);
  const deleteCustomer = async (id) => await deleteDoc(doc(db, "customers", id));

  const approveItem = async (col, id, finalAmount, comment, originalAmount, finalCustomer, originalCustomer, finalDate, originalDate, finalFrom) => {
    const updates = { status: "approved", amount: finalAmount };
    const existing = col === "expenses" ? expenses.find(e => e.id === id) : requests.find(r => r.id === id);
    const customerChanged = originalCustomer !== undefined && finalCustomer !== (originalCustomer || "");
    const dateChanged = originalDate !== undefined && finalDate !== originalDate;
    if (customerChanged) updates.customer = finalCustomer;
    if (dateChanged) updates.date = finalDate;
    if (col === "requests" && finalFrom) updates.receivedFrom = finalFrom;   // who transferred the money
    if (finalAmount !== originalAmount || customerChanged || dateChanged || comment) {
      const log = [...(existing?.editLog || [])];
      const logEntry = { date: today(), before: originalAmount, after: finalAmount, comment: comment || "" };
      // Only include customer/date fields when they actually changed — Firestore
      // rejects the whole write if any field is explicitly `undefined`.
      if (customerChanged) {
        logEntry.customerBefore = originalCustomer || "";
        logEntry.customerAfter = finalCustomer;
      }
      if (dateChanged) {
        logEntry.dateBefore = originalDate || "";
        logEntry.dateAfter = finalDate;
      }
      log.push(logEntry);
      updates.editLog = log;
    }
    try {
      await updateDoc(doc(db, col, id), updates);
    } catch (err) {
      console.error("Approve failed:", err);
      alert(`Could not approve this item: ${err.message || err}`);
    }
  };

  const rejectItem = async (col, id, comment) => {
    const existing = col === "expenses" ? expenses.find(e => e.id === id) : requests.find(r => r.id === id);
    const updates = { status: "rejected" };
    if (comment) {
      const log = [...(existing?.editLog || [])];
      log.push({ date: today(), before: existing?.amount, after: existing?.amount, comment: `REJECTED: ${comment}` });
      updates.editLog = log;
    }
    try {
      await updateDoc(doc(db, col, id), updates);
    } catch (err) {
      console.error("Reject failed:", err);
      alert(`Could not reject this item: ${err.message || err}`);
    }
  };

  // Admin comment without changing status / amount / customer / date
  const commentItem = async (col, id, comment, by = "admin") => {
    const existing = col === "expenses" ? expenses.find(e => e.id === id) : requests.find(r => r.id === id);
    const log = [...(existing?.editLog || [])];
    log.push({
      type: "comment", date: today(), by,
      before: existing?.amount ?? 0, after: existing?.amount ?? 0, comment,
    });
    try {
      await updateDoc(doc(db, col, id), { editLog: log });
    } catch (err) {
      console.error("Comment failed:", err);
      alert(`Could not save the comment: ${err.message || err}`);
    }
  };

  const deleteExpense = async (id) => await deleteDoc(doc(db, "expenses", id));
  const deleteRequest = async (id) => await deleteDoc(doc(db, "requests", id));

  // Admin confirms that an engineer-recorded (direct) fund really was received
  const verifyDirectFund = async (req) => {
    try {
      await updateDoc(doc(db, "requests", req.id), { verified: true, verifiedAt: Date.now(), verifiedBy: user?.name || "Admin" });
    } catch (err) {
      console.error("Verify failed:", err);
      alert(`Could not verify: ${err.message || err}`);
    }
  };

  // Admin marks an expense's bill as submitted (turns green). Pressing again un-marks it (with a confirm).
  const toggleExpenseSubmitted = async (exp) => {
    const next = !exp.submitted;
    if (!next && !window.confirm("Mark this expense as NOT submitted?")) return;
    try {
      await updateDoc(doc(db, "expenses", exp.id), next
        ? { submitted: true, submittedAt: Date.now(), submittedBy: user?.name || "Admin" }
        : { submitted: false, submittedAt: null, submittedBy: null });
    } catch (err) {
      console.error("Submitted toggle failed:", err);
      alert(`Could not update: ${err.message || err}`);
    }
  };

  const pendingReqCount = requests.filter(r => r.status === "pending").length;
  const unverifiedFundCount = requests.filter(r => r.source === "direct" && r.status === "approved" && !r.verified).length;
  const pendingExpCount = expenses.filter(e => e.status === "pending").length;

  const adminTabs = [
    { id: "dashboard", label: "Dashboard", short: "Home", icon: "📊" },
    { id: "received", label: "Received Funds", short: "Funds", icon: "💵" },
    { id: "requests", label: `Requests${(pendingReqCount + unverifiedFundCount) ? ` (${pendingReqCount + unverifiedFundCount})` : ""}`, short: "Requests", badge: pendingReqCount + unverifiedFundCount, icon: "📋" },
    { id: "expenses", label: `Expenses${pendingExpCount ? ` (${pendingExpCount})` : ""}`, short: "Expenses", badge: pendingExpCount, icon: "🧾" },
    { id: "database", label: "Database", short: "Data", icon: "🗄️" },
  ];
  const engTabs = [
    { id: "dashboard", label: "Dashboard", short: "Home", icon: "📊" },
    { id: "requests", label: "Fund Requests", short: "Requests", icon: "💰" },
    { id: "received", label: "Received Fund", short: "Received", icon: "💵" },
    { id: "expenses", label: "My Expenses", short: "Expenses", icon: "🧾" },
  ];
  const tabs = (user.role === "admin" && !viewingAsEngineer) ? adminTabs : engTabs;

  const renderTabFilterUI = (showExpenseExtras) => (
    <div className="filter-bar" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
      {isAdmin && <select value={filterEngineer} onChange={e => setFilterEngineer(e.target.value)} style={{ ...inputStyle, width: "auto", padding: "8px 12px" }}>
        <option value="">All Engineers</option>
        {engineers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
      </select>}
      <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ ...inputStyle, width: "auto", padding: "8px 12px" }}>
        <option value="all">All Statuses</option>
        <option value="pending">Pending</option>
        <option value="approved">Approved</option>
        <option value="rejected">Rejected</option>
        {showExpenseExtras && isAdmin && <option value="submitted">Submitted</option>}
        {showExpenseExtras && isAdmin && <option value="unsubmitted">Unsubmitted</option>}
      </select>
      {showExpenseExtras && isAdmin && (
        <select value={filterCustomer} onChange={e => setFilterCustomer(e.target.value)} style={{ ...inputStyle, width: "auto", padding: "8px 12px" }}>
          <option value="">All Customers</option>
          {[...customers].sort((a, b) => a.name.localeCompare(b.name)).map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <DateRangeFilter filter={tabDateFilter} onChange={setTabDateFilter} allMonths={allMonths} />
      </div>
      {showExpenseExtras && (
        <select value={expenseSortBy} onChange={e => setExpenseSortBy(e.target.value)} style={{ ...inputStyle, width: "auto", padding: "8px 12px" }}>
          <option value="date">Sort: Expense Date</option>
          <option value="submitted">Sort: Last Submitted First</option>
        </select>
      )}
    </div>
  );

  const handleTabClick = (id) => {
    setTab(id);
    setFilterStatus("all");
    setFilterEngineer("");
    setTabDateFilter(newDateFilter());
    setRfType("all");
    setDrawerOpen(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-page)", color: "var(--text-main)" }}>
      <style>{GLOBAL_CSS}</style>

      {/* LOADING BANNER — shown until every collection has delivered its first data */}
      {stillLoading.length > 0 && (
        <div role="status" style={{ position: "fixed", top: "env(safe-area-inset-top, 0px)", left: 0, right: 0, zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: "8px 14px", background: "#D4A017", color: "#1A1208", fontSize: 13, fontWeight: 700, boxShadow: "0 2px 10px rgba(0,0,0,0.25)" }}>
          <span style={{ width: 14, height: 14, border: "2px solid rgba(26,18,8,0.3)", borderTopColor: "#1A1208", borderRadius: "50%", display: "inline-block", animation: "dataSpin 0.8s linear infinite" }} />
          Loading data {Object.keys(loaded).length - stillLoading.length}/{Object.keys(loaded).length} ({stillLoading.join(", ")})… amounts may show 0 until it finishes
          <style>{"@keyframes dataSpin { to { transform: rotate(360deg); } }"}</style>
          <div style={{ position: "absolute", left: 0, bottom: 0, height: 3, width: ((Object.keys(loaded).length - stillLoading.length) / Object.keys(loaded).length * 100) + "%", background: "#1A1208", transition: "width 0.4s ease" }} />
        </div>
      )}

      {/* DRAWER OVERLAY */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, backdropFilter: "blur(2px)" }}
        />
      )}

      {/* SLIDE-OUT DRAWER */}
      <div style={{
        position: "fixed", top: 0, left: 0, height: "100vh", width: 270, maxWidth: "85vw",
        background: "#0A0A0A", zIndex: 300, transform: drawerOpen ? "translateX(0)" : "translateX(-100%)",
        transition: "transform 0.25s cubic-bezier(0.4,0,0.2,1)",
        display: "flex", flexDirection: "column", boxShadow: "4px 0 32px rgba(0,0,0,0.7)",
        borderRight: "1px solid #2A2416"
      }}>
        {/* Drawer Header */}
        <div style={{ padding: "20px 20px 16px", borderBottom: "1px solid #2A2416", background: "linear-gradient(135deg, #0A0A0A 0%, #1A1200 100%)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* GenRobotics Logo */}
            <GenRoboticsLogo size={44} />
            <div style={{ flex: 1 }}>
              <div style={{ color: "#D4A017", fontWeight: 900, fontSize: 15, letterSpacing: "-0.02em" }}>Field Expense Pro</div>
              
            </div>
            <button onClick={() => setDrawerOpen(false)} style={{ background: "none", border: "none", color: "#6B5B3E", cursor: "pointer", fontSize: 20, lineHeight: 1, padding: 4 }}>✕</button>
          </div>
          {/* Gold divider line */}
          <div style={{ marginTop: 14, height: 1, background: "linear-gradient(90deg, #D4A017, transparent)" }} />
          <div style={{ marginTop: 8, fontSize: 11, color: "#6B5B3E", fontWeight: 600 }}>{user.name} · {user.role.charAt(0).toUpperCase() + user.role.slice(1)}</div>
        </div>

        {/* Nav Items */}
        <div style={{ flex: 1, overflowY: "auto", padding: "12px 10px" }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => handleTabClick(t.id)} style={{
              width: "100%", textAlign: "left", display: "flex", alignItems: "center", gap: 12,
              background: tab === t.id ? "rgba(212,160,23,0.12)" : "none",
              border: tab === t.id ? "1px solid rgba(212,160,23,0.2)" : "1px solid transparent",
              borderRadius: 10, padding: "11px 14px",
              color: tab === t.id ? "#D4A017" : "#A89060",
              cursor: "pointer", fontSize: 14, fontWeight: tab === t.id ? 700 : 500,
              marginBottom: 3, transition: "all 0.15s"
            }}>
              <span style={{ fontSize: 18, width: 24, textAlign: "center" }}>{t.icon}</span>
              <span>{t.label}</span>
              {tab === t.id && <span style={{ marginLeft: "auto", width: 4, height: 20, borderRadius: 2, background: "linear-gradient(180deg,#F0C040,#8A6800)" }} />}
            </button>
          ))}
        </div>

        {/* Drawer Footer */}
        <div style={{ padding: "14px 10px", borderTop: "1px solid #2A2416" }}>
          {!permGranted && Notification?.permission !== "denied" && (
            <button onClick={() => requestNotifPermission().then(() => {})} style={{ width: "100%", background: "rgba(212,160,23,0.1)", border: "1px solid #D4A017", borderRadius: 10, color: "#D4A017", padding: "9px 14px", cursor: "pointer", fontSize: 12, fontWeight: 700, marginBottom: 8 }}>🔔 Enable Alerts</button>
          )}
          <button onClick={handleLogout} style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid #2A2416", borderRadius: 10, color: "#6B5B3E", padding: "9px 14px", cursor: "pointer", fontSize: 13, textAlign: "left" }}>← Sign out</button>
        </div>
      </div>

      {/* TOP NAV BAR — Layer 1: App Identity Only */}
      <div className="top-bar" style={{ background: "#0A0A0A", padding: "0 20px", position: "sticky", top: 0, zIndex: 100, borderBottom: "1px solid #2A2416", boxShadow: "0 2px 20px rgba(0,0,0,0.6)" }}>
        <div className="top-bar-inner" style={{ width: "100%", margin: 0, display: "flex", alignItems: "center", gap: 14, height: 56 }}>

          {/* Hamburger Button */}
          <button
            onClick={() => setDrawerOpen(true)}
            style={{ background: "none", border: "none", cursor: "pointer", padding: 6, display: "flex", flexDirection: "column", gap: 5, flexShrink: 0 }}
            aria-label="Open menu"
          >
            <span style={{ display: "block", width: 22, height: 2, background: "#D4A017", borderRadius: 2 }} />
            <span style={{ display: "block", width: 16, height: 2, background: "#D4A017", borderRadius: 2 }} />
            <span style={{ display: "block", width: 22, height: 2, background: "#D4A017", borderRadius: 2 }} />
          </button>

          {/* GenRobotics Logo + App Name — centred */}
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
            <GenRoboticsLogo size={36} />
            <div style={{ color: "#D4A017", fontWeight: 900, fontSize: 15, letterSpacing: "-0.02em" }}>
              Field Expense Pro
            </div>
          </div>

          {/* Right side actions */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            <Avatar user={user} size={30} />
            <NotifBell count={unread} onClick={() => { setShowNotifPanel(v => !v); markRead(); }} />
          </div>
        </div>
      </div>

      {/* PAGE TITLE BAR — Layer 2: Current Window Name */}
      <div className="title-bar" style={{ background: "#111008", borderBottom: "1px solid #2A2416", padding: "0 20px" }}>
        <div style={{ width: "100%", margin: 0, height: 36, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 15 }}>{tabs.find(t => t.id === tab)?.icon}</span>
          <span style={{ color: "#A89060", fontWeight: 700, fontSize: 13, letterSpacing: "0.01em" }}>
            {tabs.find(t => t.id === tab)?.label}
          </span>
          {isReadOnly && (
            <span style={{ marginLeft: 8, fontSize: 11, color: "#D4A017", background: "rgba(212,160,23,0.1)", border: "1px solid rgba(212,160,23,0.25)", borderRadius: 6, padding: "2px 8px", fontWeight: 700 }}>
              READ-ONLY
            </span>
          )}
        </div>
      </div>

      {/* CONTENT */}
      <div className="app-content" style={{ width: "100%", margin: 0, padding: "28px 24px", boxSizing: "border-box" }}>

        {isReadOnly && (
          <div style={{ background: "#FEF2F2", border: "1px solid #F87171", color: "#991B1B", padding: "12px 20px", borderRadius: 12, marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <span style={{ fontSize: 14 }}>⚠️ Viewing as <strong>{activeUser.name}</strong> (Read-Only Mode)</span>
            <Button small variant="danger" onClick={() => { setViewingAsEngineer(null); setTab("dashboard"); }}>Exit View</Button>
          </div>
        )}

        {/* ── DASHBOARD ── */}
        {tab === "dashboard" && (
          <>
            {isAdmin ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
                  <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#D4A017" }}>Welcome, {activeUser.name} 👋</h2>
                  <div className="head-actions" style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Filter Period</div>
                      <DateRangeFilter filter={dashFilter} onChange={setDashFilter} allMonths={allMonths} />
                    </div>
                    <Button variant="success" onClick={() => setShowReportModal(true)}>📥 Expense Report</Button>
                  </div>
                </div>

                {(() => {
                  const mR = requests.filter(r => inRange(r.date, dashFilter));
                  const mE = expenses.filter(e => inRange(e.date, dashFilter));
                  const pendingReqCount = mR.filter(r => r.status === "pending").length;
                  const pendingExpCount = mE.filter(e => e.status === "pending").length;
                  return (
                    <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--input-bg)", border: "1px solid var(--border)", borderRadius: 10, padding: "8px 14px" }}>
                        <span style={{ fontSize: 16 }}>⏳</span>
                        <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Pending Fund Requests</span>
                        <span style={{ fontSize: 15, fontWeight: 800, color: "#F59E0B" }}>{pendingReqCount}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--input-bg)", border: "1px solid var(--border)", borderRadius: 10, padding: "8px 14px" }}>
                        <span style={{ fontSize: 16 }}>📋</span>
                        <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Pending Expenses</span>
                        <span style={{ fontSize: 15, fontWeight: 800, color: "#EF4444" }}>{pendingExpCount}</span>
                      </div>
                    </div>
                  );
                })()}

                <FundSummaryCard expenses={expenses} requests={requests} receivedFunds={receivedFunds} dashFilter={dashFilter} />
                <CustomerExpenseSummary expenses={expenses} customers={customers} allMonths={allMonths} isAdmin={isAdmin} engineers={engineers} dashFilter={dashFilter} />
                <EngineerGrid expenses={expenses} requests={requests} dashFilter={dashFilter} engineers={engineers} onViewEngineer={setViewingAsEngineer} />
              </>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
                  <div>
                    <h2 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 800, color: "#D4A017" }}>{isReadOnly ? `Profile: ${activeUser.name}` : `Welcome, ${activeUser.name} 👋`}</h2>
                    <p style={{ margin: 0, color: "var(--text-muted)", fontSize: 14 }}>{activeUser.department}</p>
                  </div>
                  <div className="head-actions" style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Filter Period</div>
                      <DateRangeFilter filter={dashFilter} onChange={setDashFilter} allMonths={allMonths} />
                    </div>
                    {!isReadOnly && (
                      <>
                        <Button onClick={() => setShowFundForm(true)} variant="outline">💰 Request Funds</Button>
                        <Button onClick={() => { setEditExpense(null); setShowExpenseForm(true); }}>🧾 Add Expense</Button>
                      </>
                    )}
                  </div>
                </div>
                
                <Card style={{ marginBottom: 24 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>📒 My Ledger</h3>
                    <span style={{ fontSize: 12, color: "var(--text-light)" }}>{rangeLabel(dashFilter)}</span>
                  </div>
                  <div className="stat-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
                    {[
                      { label: "Approved Funds", value: fmt(periodApprovedFunds), color: "#10B981", icon: "💰" },
                      { label: "Approved Expenses", value: fmt(periodApprovedExpenses), color: "#EF4444", icon: "🧾" },
                      ...(ledgerFiltered ? [
                        { label: `${periodWord(dashFilter)} ${periodNet < 0 ? "Reimbursement" : "Balance"}`, value: fmt(periodNet), color: periodNet < 0 ? "#EF4444" : "#D4A017", icon: "📊" },
                        ...(ledgerShowPrev ? [
                          { label: periodPrevBal < 0 ? "Prev. Reimbursement" : "Prev. Balance", value: fmt(periodPrevBal), color: periodPrevBal < 0 ? "#EF4444" : "#D4A017", icon: "⏮️" },
                          { label: `Closing ${periodClosing < 0 ? "Reimbursement" : "Balance"}`, value: fmt(periodClosing), color: periodClosing < 0 ? "#EF4444" : "#D4A017", icon: "🧮" },
                        ] : []),
                      ] : [
                        { label: periodNet < 0 ? "Reimbursement" : "Balance", value: fmt(periodNet), color: periodNet < 0 ? "#EF4444" : "#D4A017", icon: "📊" },
                      ]),
                    ].map(item => (
                      <div key={item.label} style={{ background: "var(--input-bg)", borderRadius: 12, padding: "14px 16px", textAlign: "center" }}>
                        <div style={{ fontSize: 22, marginBottom: 4 }}>{item.icon}</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: item.color }}>{item.value}</div>
                        <div style={{ fontSize: 11, color: "var(--text-light)", marginTop: 2 }}>{item.label}</div>
                      </div>
                    ))}
                  </div>
                </Card>
                
                <CustomerExpenseSummary expenses={myExpenses} customers={customers} allMonths={allMonths} isAdmin={false} dashFilter={dashFilter} />

                <Card>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}><h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Recent Expenses <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text-light)" }}>· {rangeLabel(dashFilter)}</span></h3><Button small variant="ghost" onClick={() => setTab("expenses")}>View all →</Button></div>
                  <ExpenseList 
                    expenses={[...periodMyExpenses].sort((a,b) => new Date(b.date||0) - new Date(a.date||0)).slice(0, 5)} 
                    onEdit={e => { setEditExpense(e); setShowExpenseForm(true); }} 
                    onComment={e => setCommentExpense(e)}
                    onViewAttachment={setViewAttachment} 
                    onDelete={exp => { setDeleteItem(exp); setDeleteItemType("expense"); }} 
                    filter={{ dateRange: { mode: "all" }, status: "all" }} 
                    isReadOnly={isReadOnly}
                    entryNos={entryNos}
                  />
                </Card>
              </>
            )}
          </>
        )}

        {/* ── RECEIVED FUNDS (admin only) ── */}
        {tab === "received" && isAdmin && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
              <div>
                <h2 style={{ margin: "0 0 2px", fontSize: 22, fontWeight: 800 }}>💵 Received Funds</h2>
                <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>Record incoming funds with date, purpose and PFR details</p>
              </div>
              <Button variant="teal" onClick={() => { setEditReceivedFund(null); setShowReceivedFundModal(true); }}>+ Add Received Fund</Button>
            </div>

            <div className="stat-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 20 }}>
              {(() => {
                const filtered = receivedFunds.filter(f => inRange(f.date, rfDateFilter));
                const total = filtered.reduce((s, f) => s + f.amount, 0);
                const entries = filtered.length;
                const latest = [...filtered].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
                return [
                  { label: "Total Received", value: fmt(total), icon: "💵", color: "#10B981" },
                  { label: "Entries", value: entries, icon: "📋", color: "#D4A017" },
                  { label: "Latest Entry", value: latest ? latest.date : "—", icon: "📅", color: "#8B5CF6" },
                ];
              })().map(s => (
                <Card key={s.label} style={{ padding: "16px 18px" }}>
                  <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 12, color: "var(--text-light)", marginTop: 2 }}>{s.label}</div>
                </Card>
              ))}
            </div>

            <div style={{ marginBottom: 16 }}>
              <DateRangeFilter filter={rfDateFilter} onChange={setRfDateFilter} allMonths={allMonths} />
            </div>
            <Card>
              <ReceivedFundList funds={receivedFunds} filter={{ dateRange: rfDateFilter }}
                onEdit={f => { setEditReceivedFund(f); setShowReceivedFundModal(true); }}
                onDelete={f => { setDeleteItem(f); setDeleteItemType("received"); }}
                isReadOnly={isReadOnly} />
            </Card>
          </>
        )}

        {/* ── RECEIVED FUND (engineer): money received via approved requests + money sent directly ── */}
        {tab === "received" && !isAdmin && (() => {
          const C_REQ = "#3B82F6", C_DIR = "#10B981";
          const all = requests
            .filter(r => r.engineerId === activeUser.id && inRange(r.date, tabDateFilter) && (r.source === "direct" || r.status === "approved"))
            .map(r => ({ ...r, kind: r.source === "direct" ? "direct" : "request" }));
          const shown = all
            .filter(r => rfType === "all" || r.kind === rfType)
            .sort((a, b) => (new Date(b.date || 0) - new Date(a.date || 0)) || ((b.createdAt || 0) - (a.createdAt || 0)));
          const counted = all.filter(fundCounts);
          const sum = (list) => list.reduce((s, r) => s + r.amount, 0);
          const total = sum(counted);
          const viaReq = sum(counted.filter(r => r.kind === "request"));
          const direct = sum(counted.filter(r => r.kind === "direct"));
          const awaiting = sum(all.filter(r => r.kind === "direct" && r.status === "approved" && !r.verified));
          return (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
                <div>
                  <h2 style={{ margin: "0 0 2px", fontSize: 22, fontWeight: 800 }}>💵 Received Fund</h2>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>Funds received through approved requests and funds sent to you directly</p>
                </div>
                {!isReadOnly && <Button onClick={() => setShowDirectFundForm(true)}>+ Add Received Fund</Button>}
              </div>

              <div className="stat-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14, marginBottom: 14 }}>
                {[
                  { label: "Total Received", value: fmt(total), icon: "💰", color: "#D4A017" },
                  { label: "Via Fund Request", value: fmt(viaReq), icon: "📋", color: C_REQ },
                  { label: "Direct (no request)", value: fmt(direct), icon: "💵", color: C_DIR },
                  { label: "Direct · Awaiting Verification", value: fmt(awaiting), icon: "⏳", color: "#F59E0B" },
                ].map(c => (
                  <Card key={c.label} style={{ padding: "16px 18px", borderTop: `3px solid ${c.color}` }}>
                    <div style={{ fontSize: 22, marginBottom: 6 }}>{c.icon}</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: c.color }}>{c.value}</div>
                    <div style={{ fontSize: 12, color: "var(--text-light)", marginTop: 2 }}>{c.label}</div>
                  </Card>
                ))}
              </div>

              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 12, color: "var(--text-muted)", marginBottom: 14 }}>
                <span><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: C_REQ, marginRight: 6 }} />Received via fund request</span>
                <span><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: C_DIR, marginRight: 6 }} />Received directly (no request)</span>
              </div>

              <div className="filter-bar" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
                <select value={rfType} onChange={e => setRfType(e.target.value)} style={{ ...inputStyle, width: "auto", padding: "8px 12px" }}>
                  <option value="all">All Received</option>
                  <option value="request">Via Fund Request</option>
                  <option value="direct">Direct (no request)</option>
                </select>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <DateRangeFilter filter={tabDateFilter} onChange={setTabDateFilter} allMonths={allMonths} />
                </div>
              </div>

              <Card>
                {shown.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-light)", fontSize: 14 }}>No received funds recorded.</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {shown.map(r => {
                      const isReq = r.kind === "request";
                      const col = isReq ? C_REQ : C_DIR;
                      const hasLog = r.editLog && r.editLog.length > 0;
                      const origAmt = hasLog && r.editLog[0].before !== undefined ? r.editLog[0].before : r.amount;
                      const amtEdited = isReq && parseFloat(origAmt) !== parseFloat(r.amount);
                      return (
                        <div key={r.id} className="item-row" style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", background: isReq ? "rgba(59,130,246,0.07)" : "rgba(16,185,129,0.07)", borderRadius: 12, border: `1px solid ${isReq ? "rgba(59,130,246,0.35)" : "rgba(16,185,129,0.35)"}`, boxShadow: `inset 4px 0 0 ${col}` }}>
                          <div style={{ width: 40, height: 40, borderRadius: 10, background: isReq ? "rgba(59,130,246,0.15)" : "rgba(16,185,129,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>{isReq ? "📋" : "💵"}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 2 }}>
                              <span style={{ fontWeight: 800, fontSize: 15, color: col }}>{fmt(r.amount)}</span>
                              {isReq
                                ? <span style={{ fontSize: 10, background: "rgba(59,130,246,0.18)", color: "#60A5FA", padding: "1px 8px", borderRadius: 10, fontWeight: 700 }}>📋 VIA REQUEST</span>
                                : <span style={{ fontSize: 10, background: "rgba(16,185,129,0.18)", color: "#34D399", padding: "1px 8px", borderRadius: 10, fontWeight: 700 }}>💵 DIRECT</span>}
                              {!isReq && (r.status === "rejected"
                                ? <Badge status="rejected" />
                                : r.verified
                                  ? <span style={{ fontSize: 10, background: "#D1FAE5", color: "#065F46", padding: "1px 7px", borderRadius: 10, fontWeight: 700 }}>✔ VERIFIED</span>
                                  : <span style={{ fontSize: 10, background: "#FEF3C7", color: "#92400E", padding: "1px 7px", borderRadius: 10, fontWeight: 700 }}>⏳ AWAITING VERIFICATION</span>)}
                            </div>
                            {amtEdited && <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 2 }}><span style={{ textDecoration: "line-through" }}>Requested {fmt(origAmt)}</span> → approved {fmt(r.amount)}</div>}
                            <div style={{ fontSize: 13, color: "var(--text-muted)" }}>{r.reason}</div>
                            {r.customer && <div style={{ fontSize: 12, color: "#7C3AED", fontWeight: 600, marginTop: 2 }}>👥 {r.customer}</div>}
                            {r.receivedFrom && <div style={{ fontSize: 12, color: "#7C3AED", fontWeight: 600, marginTop: 2 }}>👤 {isReq ? "Transferred from" : "Received from"}: {r.receivedFrom}</div>}
                            <div style={{ fontSize: 12, color: "var(--text-light)", marginTop: 2 }}>{r.date}{!isReq && r.verified && r.verifiedBy ? ` · verified by ${r.verifiedBy}` : ""}</div>
                          </div>
                          {!isReadOnly && !isReq && !r.verified && r.status !== "rejected" && (
                            <div className="item-side item-actions" style={{ flexShrink: 0, display: "flex", gap: 6 }}>
                              <Button small variant="danger" onClick={() => { setDeleteItem(r); setDeleteItemType("request"); }}>🗑️</Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </>
          );
        })()}

        {/* ── FUND REQUESTS ── */}
        {tab === "requests" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Fund Requests</h2>
              {!isAdmin && !isReadOnly && <Button onClick={() => setShowFundForm(true)}>💰 New Request</Button>}
            </div>
            {isAdmin && (
              <ApprovedPendingSummary filterStatus={filterStatus} onStatusClick={setFilterStatus}
                items={requests.filter(r => inRange(r.date, tabDateFilter) && (!filterEngineer || r.engineerId === filterEngineer)).map(r => ({ ...r, status: effStatus(r) }))} />
            )}
            {renderTabFilterUI(false)}
            <Card>
              <RequestList requests={requests} isAdmin={isAdmin} engineerId={activeUser.id}
                filter={{ dateRange: tabDateFilter, status: filterStatus, engineer: filterEngineer }}
                onReview={req => setReviewItem(req)}
                onVerify={verifyDirectFund}
                onDelete={req => { setDeleteItem(req); setDeleteItemType("request"); }} 
                isReadOnly={isReadOnly} />
            </Card>
          </>
        )}

        {/* ── EXPENSES ── */}
        {tab === "expenses" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{isAdmin ? "All Expenses" : "My Expenses"}</h2>
              {!isAdmin && !isReadOnly && <Button onClick={() => { setEditExpense(null); setShowExpenseForm(true); }}>🧾 Add Expense</Button>}
            </div>
            {isAdmin && (
              <ApprovedPendingSummary filterStatus={filterStatus} onStatusClick={setFilterStatus}
                items={expenses.filter(e => inRange(e.date, tabDateFilter) && (!filterEngineer || e.engineerId === filterEngineer) && (!filterCustomer || e.customer === filterCustomer))} />
            )}
            {renderTabFilterUI(true)}
            {isAdmin && (() => {
              const expFilter = { dateRange: tabDateFilter, status: filterStatus, engineer: filterEngineer, customer: filterCustomer };
              const visible = filterExpenses(expenses, expFilter, true);   // everything the filter shows can be selected
              const visibleIds = visible.map(e => e.id);
              const selected = visible.filter(e => selectedExpIds.includes(e.id));
              const allSelected = visible.length > 0 && selected.length === visible.length;
              const target = selected;                                       // only what the admin has ticked
              const targetBills = target.reduce((s, e) => s + expenseBillCount(e), 0);
              const engName = filterEngineer ? engineers.find(u => u.id === filterEngineer)?.name : "";
              const busy = !!zipProgress;
              // expenses downloaded in the last ZIP that are still unsubmitted
              const pendingMark = expenses.filter(e => justDownloadedIds.includes(e.id) && !e.submitted);
              const markDownloadedSubmitted = async () => {
                if (!window.confirm(`Mark ${pendingMark.length} downloaded expense${pendingMark.length === 1 ? "" : "s"} as Submitted?`)) return;
                try {
                  for (let i = 0; i < pendingMark.length; i += 400) {
                    const batch = writeBatch(db);
                    pendingMark.slice(i, i + 400).forEach(e => batch.update(doc(db, "expenses", e.id), { submitted: true, submittedAt: Date.now(), submittedBy: user?.name || "Admin" }));
                    await batch.commit();
                  }
                  setJustDownloadedIds([]);
                  setSelectedExpIds([]);
                } catch (err) {
                  console.error("Mark submitted failed:", err);
                  alert(`Could not update: ${err.message || err}`);
                }
              };
              const run = async () => {
                if (!targetBills || busy) return;
                setZipProgress({ done: 0, total: targetBills });
                try {
                  const n = await downloadExpensesZip({
                    expenses: target,
                    zipName: expenseZipName({ engineerName: engName, dateRange: tabDateFilter, customer: filterCustomer, selectedOnly: selected.length > 0 }),
                    groupByEngineer: !filterEngineer,
                    onProgress: (done, total) => setZipProgress({ done, total }),
                  });
                  if (!n) alert("No downloadable bills found in this selection.");
                  else setJustDownloadedIds(target.filter(e => !e.submitted).map(e => e.id));
                } catch (err) {
                  console.error(err);
                  alert("Could not create the ZIP. Please check your internet connection and try again.");
                } finally { setZipProgress(null); }
              };
              return (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 12, padding: "10px 14px", background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12 }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, fontWeight: 600, color: "var(--text-main)", cursor: visible.length ? "pointer" : "default" }}>
                    <input type="checkbox" checked={allSelected} disabled={!visible.length}
                      onChange={() => setSelectedExpIds(allSelected ? [] : visibleIds)}
                      style={{ width: 18, height: 18, accentColor: "#D4A017" }} />
                    Select all ({visible.length})
                    {selected.length > 0 && <span style={{ color: "var(--text-muted)", fontWeight: 500 }}>· {selected.length} selected</span>}
                  </label>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {pendingMark.length > 0 && !busy && (
                      <>
                        <Button variant="success" onClick={markDownloadedSubmitted}>✔ Mark {pendingMark.length} downloaded as Submitted</Button>
                        <Button small variant="ghost" onClick={() => setJustDownloadedIds([])} title="Dismiss">✕</Button>
                      </>
                    )}
                    {selected.length > 0 && !busy && <Button small variant="ghost" onClick={() => setSelectedExpIds([])}>Clear</Button>}
                    {selected.length > 0 && (
                      <Button onClick={run} disabled={!targetBills || busy}>
                        {busy ? `Preparing ${zipProgress.done}/${zipProgress.total}…` : `⬇️ Download ZIP (${selected.length} selected · ${targetBills} bill${targetBills === 1 ? "" : "s"})`}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })()}
            <Card>
              <ExpenseList expenses={isAdmin ? expenses : myExpenses} entryNos={entryNos}
                selectedIds={isAdmin ? selectedExpIds : undefined}
                onToggleSelect={isAdmin ? (id => setSelectedExpIds(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])) : undefined}
                onEdit={e => { setEditExpense(e); setShowExpenseForm(true); }}
                onComment={e => setCommentExpense(e)}
                onViewAttachment={setViewAttachment}
                onReview={exp => setReviewItem(exp)}
                onDelete={exp => { setDeleteItem(exp); setDeleteItemType("expense"); }}
                onToggleSubmitted={toggleExpenseSubmitted}
                isAdmin={isAdmin}
                isReadOnly={isReadOnly}
                filter={{ dateRange: tabDateFilter, status: filterStatus, engineer: filterEngineer, customer: filterCustomer }}
                sortBy={expenseSortBy} />
            </Card>
          </>
        )}

        {/* ── DATABASE (admin only) ── */}
        {tab === "database" && isAdmin && (
          <AdminDatabase
            users={allUsers} customers={customers}
            onSaveUser={saveUser} onDeleteUser={deleteUser}
            onSaveCustomer={saveCustomer} onDeleteCustomer={deleteCustomer}
          />
        )}
      </div>

      {/* ── BOTTOM TAB BAR (phones / small tablets) ── */}
      <nav className="bottom-nav" aria-label="Main navigation">
        {tabs.map(t => (
          <button key={t.id} className={`bn-item${tab === t.id ? " active" : ""}`} onClick={() => handleTabClick(t.id)}>
            <span className="bn-ico">{t.icon}{t.badge > 0 && <span className="bn-badge">{t.badge}</span>}</span>
            <span className="bn-lbl">{t.short || t.label}</span>
          </button>
        ))}
      </nav>

      {/* ── MODALS ── */}
      {showDirectFundForm && !isReadOnly && !isAdmin && <DirectFundForm user={activeUser} onSubmit={addRequest} onClose={() => setShowDirectFundForm(false)} />}
      {showFundForm && !isReadOnly && <FundRequestForm user={activeUser} onSubmit={addRequest} onClose={() => setShowFundForm(false)} customers={customers} />}
      {showExpenseForm && !isReadOnly && <ExpenseForm user={activeUser} availableBalance={editExpense ? availableBalance + editExpense.amount : availableBalance} onSubmit={addExpense} onClose={() => { setShowExpenseForm(false); setEditExpense(null); }} editItem={editExpense} customers={customers} />}
      {showReceivedFundModal && isAdmin && <ReceivedFundModal onSave={saveReceivedFund} onClose={() => { setShowReceivedFundModal(false); setEditReceivedFund(null); }} editItem={editReceivedFund} />}
      {showReportModal && isAdmin && <ExpenseReportModal engineers={engineers} expenses={expenses} receivedFunds={receivedFunds} requests={requests} onClose={() => setShowReportModal(false)} />}

      {commentExpense && !isReadOnly && !isAdmin && (
        <CommentModal item={commentExpense} onClose={() => setCommentExpense(null)}
          onSave={(id, text) => commentItem("expenses", id, text, "engineer")} />
      )}

      {reviewItem && !isReadOnly && (
        <AdminReviewModal item={reviewItem} type={reviewItem.type} onClose={() => setReviewItem(null)} customers={customers} entryNo={reviewItem.type === "expense" ? entryNos[reviewItem.id] : undefined}
          onApprove={(id, amt, comment, origAmt, finalCustomer, origCustomer, finalDate, origDate, finalFrom) => approveItem(reviewItem.type === "expense" ? "expenses" : "requests", id, amt, comment, origAmt, finalCustomer, origCustomer, finalDate, origDate, finalFrom)}
          onReject={(id, comment) => rejectItem(reviewItem.type === "expense" ? "expenses" : "requests", id, comment)}
          onComment={(id, comment) => commentItem(reviewItem.type === "expense" ? "expenses" : "requests", id, comment)} />
      )}

      {deleteItem && !isReadOnly && (
        <ConfirmDeleteModal item={deleteItem} itemType={deleteItemType}
          onConfirm={(id) => {
            if (deleteItemType === "expense") deleteExpense(id);
            else if (deleteItemType === "request") deleteRequest(id);
            else if (deleteItemType === "received") deleteReceivedFund(id);
          }}
          onClose={() => { setDeleteItem(null); setDeleteItemType("expense"); }} />
      )}

      {viewAttachment && (() => {
        // Normalise to array for both legacy and new multi-bill format
        const billList = viewAttachment.attachments?.length > 0
          ? viewAttachment.attachments
          : viewAttachment.attachment
            ? [{ data: viewAttachment.attachment, name: viewAttachment.attachName || "bill" }]
            : [];
        return (
          <MultiBillViewer
            bills={billList}
            exp={viewAttachment}
            onClose={() => setViewAttachment(null)}
            onDownload={(idx) => downloadAttachment(viewAttachment, idx)}
          />
        );
      })()}

      {/* ── NOTIFICATION PANEL, ALERTS & TOASTS ── */}
      {showNotifPanel && <NotifPanel notifs={notifHistory} onClear={clearHistory} onClose={() => setShowNotifPanel(false)} />}
      
      {/* NEW: Swiggy/Rapido Style Full Screen Alert */}
      <IncomingRequestAlert 
        alert={urgentAlert} 
        onDismiss={stopSound} 
        onAccept={(alertInfo) => {
          if (alertInfo.actionTab) setTab(alertInfo.actionTab);
          stopSound();
          markRead();
        }} 
      />

      <ToastContainer 
        toasts={toasts} 
        onDismiss={dismissToast} 
        onToastClick={(t) => { 
          if (t.actionTab) setTab(t.actionTab);
          markRead();
        }} 
      />
    </div>
  );
}