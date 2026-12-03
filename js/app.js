/* ===================== CONFIG ===================== */
const CFG = {
  startISO: "2026-12-06T10:30:00+07:00",
  endISO: "2026-12-06T12:00:00+07:00",
  venueName: "Trường Đại học Khoa học Tự nhiên – Cơ sở 1",
  venueAddress: "227 Nguyễn Văn Cừ, Phường Chợ Quán, TP.HCM",
  // TODO(Lộc): chốt toạ độ điểm đứng trong sân trường. Hiện đang là điểm gần đúng của trường.
  meet: { lat: 10.7626203, lng: 106.6820152, label: "Sân trường KHTN" },
  parking: {
    nowzone: { lat: 10.7643404, lng: 106.6824603, name: "Nowzone", addr: "235 Nguyễn Văn Cừ" },
    sphcm:   { lat: 10.761394,  lng: 106.6821834, name: "ĐH Sư phạm TP.HCM", addr: "280 An Dương Vương" }
  }
};

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const pad = n => String(n).padStart(2, "0");

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast.id);
  toast.id = setTimeout(() => t.classList.remove("show"), 2200);
}

/* ===================== TÊN KHÁCH TỪ #HASH ===================== */
// Link dạng  .../#anh-minh  hoặc  .../#Chị-Lan  (chỉ có tên, không có giờ)
const PRONOUNS = ["anh", "chị", "em", "bạn", "cô", "chú", "bác", "thầy", "dì", "cậu"];
function guestFromHash() {
  let h = location.hash.slice(1);
  try { h = decodeURIComponent(h); } catch (e) { /* giữ nguyên */ }
  h = h.replace(/[-_+.]+/g, " ").replace(/[^\p{L}\p{N} ]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (!h || /^(map|card|contact)$/i.test(h)) return "";
  if (h !== h.toLowerCase()) return h; // người gửi đã viết hoa sẵn thì giữ nguyên
  return h.split(" ").map((w, i) =>
    i === 0 && PRONOUNS.includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)
  ).join(" ");
}
function renderGuest() {
  const name = guestFromHash();
  $("#guestName").textContent = name || "bạn";
}
addEventListener("hashchange", renderGuest);
renderGuest();

/* ===================== COUNTDOWN ===================== */
function tick() {
  const el = $("#countdown");
  const now = Date.now(), start = new Date(CFG.startISO).getTime(), end = new Date(CFG.endISO).getTime();
  if (now >= end) { el.innerHTML = `<div class="cd-msg">Cảm ơn bạn đã đến chung vui 💛</div>`; return; }
  if (now >= start) { el.innerHTML = `<div class="cd-msg">Đang diễn ra – hẹn gặp bạn ở sân trường!</div>`; return; }
  let s = Math.floor((start - now) / 1000);
  const d = Math.floor(s / 86400); s %= 86400;
  const h = Math.floor(s / 3600); s %= 3600;
  const m = Math.floor(s / 60); s %= 60;
  el.innerHTML = [[d, "ngày"], [h, "giờ"], [m, "phút"], [s, "giây"]]
    .map(([v, l]) => `<div class="cd"><b>${pad(v)}</b><span>${l}</span></div>`).join("");
}
tick();
setInterval(tick, 1000);

/* ===================== LỊCH + CHIA SẺ ===================== */
$("#calBtn").addEventListener("click", () => {
  const z = iso => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: "Lễ tốt nghiệp của Phước Lộc (HCMUS)",
    dates: `${z(CFG.startISO)}/${z(CFG.endISO)}`,
    location: `${CFG.venueName}, ${CFG.venueAddress}`,
    details: "Khung giờ nên tới: 10:30–12:00. Dress code thoải mái, không cần quà. Xem đường đi: " + location.href.split("#")[0]
  });
  window.open("https://calendar.google.com/calendar/render?" + p, "_blank", "noopener");
});

$("#shareBtn").addEventListener("click", async () => {
  const data = { title: "Thiệp mời tốt nghiệp – Phước Lộc", text: "Thân mời bạn đến chung vui ngày tốt nghiệp của Lộc nhé!", url: location.href.split("#")[0] };
  try {
    if (navigator.share) await navigator.share(data);
    else { await navigator.clipboard.writeText(data.url); toast("Đã copy link ✓"); }
  } catch (e) { /* người dùng huỷ */ }
});

/* ===================== HIỆN DẦN KHI CUỘN ===================== */
const io = "IntersectionObserver" in window
  ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .08 })
  : null;
$$(".reveal").forEach(el => io ? io.observe(el) : el.classList.add("in"));

/* ===================== BẢN ĐỒ TỪNG BƯỚC ===================== */
const state = { park: "nowzone", step: 0, routeCache: {} };
let map, layers = [];

const km = m => m >= 1000 ? (m / 1000).toFixed(1) + " km" : Math.round(m / 10) * 10 + " m";
function haversine(a, b) {
  const R = 6371000, r = x => x * Math.PI / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function pinIcon(html, cls = "", label = "") {
  return L.divIcon({
    className: "",
    html: `<div class="pin ${cls}">${html}${label ? `<span class="pin-label">${label}</span>` : ""}</div>`,
    iconSize: [34, 34], iconAnchor: [17, 17]
  });
}
// Tuyến đi bộ thật từ máy chủ định tuyến công cộng; lỗi thì vẽ đường thẳng.
async function walkRoute(a, b) {
  const key = `${a.lat},${a.lng}`;
  if (state.routeCache[key]) return state.routeCache[key];
  const fallback = { pts: [[a.lat, a.lng], [b.lat, b.lng]], dist: haversine(a, b), exact: false };
  try {
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 4000);
    const url = `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
    const r = await fetch(url, { signal: ctl.signal }); clearTimeout(to);
    const j = await r.json();
    const rt = j.routes && j.routes[0];
    if (!rt) throw 0;
    const res = { pts: rt.geometry.coordinates.map(([x, y]) => [y, x]), dist: rt.distance, exact: true };
    return (state.routeCache[key] = res);
  } catch (e) { return fallback; }
}

function steps() {
  const p = CFG.parking[state.park];
  const dist = haversine(p, CFG.meet);
  return [
    { t: "Tới khu Nguyễn Văn Cừ", x: `Trường ở ${CFG.venueAddress}. Mình gửi xe gần đó rồi đi bộ vào.`, m: "" },
    { t: `Gửi xe ở ${p.name}`, x: `${p.name}, ${p.addr}. Nhớ giữ kỹ vé xe nhé.`, m: "" },
    { t: "Đi bộ vào trường", x: "Đi bộ tới cổng Trường ĐH KHTN, 227 Nguyễn Văn Cừ rồi vào sân trường.", m: `Khoảng ${km(dist)} (đường chim bay)` },
    { t: "Gặp Lộc ở sân trường", x: "Tới sân trường là thấy Lộc. Chưa thấy thì nhắn Messenger hoặc gọi Lộc nhé!", m: "10:30 – 12:00 · Chủ Nhật 06.12" }
  ];
}

function clearLayers() { layers.forEach(l => map.removeLayer(l)); layers = []; }
const add = l => { l.addTo(map); layers.push(l); return l; };

async function renderMap() {
  if (!map) return;
  const p = CFG.parking[state.park], i = state.step;
  const token = state.token = (state.token || 0) + 1;
  clearLayers();
  const P = [p.lat, p.lng], M = [CFG.meet.lat, CFG.meet.lng];

  // Chỉ hiện cái cần thiết ở mỗi bước
  add(L.marker(P, { icon: pinIcon("🛵", i === 3 ? "dim" : "", p.name) }));
  if (i >= 2) add(L.marker(M, { icon: pinIcon("", i === 3 ? "loc" : "dim", i === 3 ? "Lộc ở đây!" : CFG.meet.label) }));

  if (i >= 2) {
    const r = await walkRoute(p, CFG.meet);
    if (token !== state.token) return; // đã đổi bước hoặc đổi chỗ gửi xe
    add(L.polyline(r.pts, { color: "#1f5ba8", weight: 5, opacity: .95, lineCap: "round", className: "route" }));
    state.routeMeta = `Khoảng ${km(r.dist)}${r.exact ? " đi bộ" : " (đường chim bay)"}`;
    updateStepText();
  }

  const b = L.latLngBounds([P, M]);
  if (i === 0) map.flyToBounds(b.pad(.6), { duration: .8, maxZoom: 17 });
  else if (i === 1) map.flyTo(P, 18, { duration: .8 });
  else if (i === 2) map.flyToBounds(b.pad(.4), { duration: .8, maxZoom: 19 });
  else map.flyTo(M, 18, { duration: .8 });
}

function updateStepText() {
  const S = steps(), s = S[state.step];
  $("#stepNo").textContent = state.step + 1;
  $("#stepTitle").textContent = s.t;
  $("#stepText").textContent = s.x;
  $("#stepMeta").textContent = state.step === 2 && state.routeMeta ? state.routeMeta : s.m;
  $$("#dots i").forEach((d, k) => d.classList.toggle("on", k <= state.step));
  $("#prevBtn").disabled = state.step === 0;
  const last = state.step === S.length - 1;
  $("#nextBtn").textContent = last ? "↺ Xem lại" : "Tiếp →";
}

function updateLinks() {
  const p = CFG.parking[state.park];
  $("#dirBtn").href = "https://www.google.com/maps/dir/?api=1&travelmode=walking" +
    `&origin=${p.lat},${p.lng}&destination=${encodeURIComponent(CFG.venueName + ", " + CFG.venueAddress)}`;
  $("#gmapBtn").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(CFG.venueName + " " + CFG.venueAddress);
}

function go(step) {
  state.step = Math.max(0, Math.min(3, step));
  updateStepText();
  renderMap();
}

function initMap() {
  $("#dots").innerHTML = "<i></i><i></i><i></i><i></i>";
  updateLinks();
  updateStepText();
  if (typeof L === "undefined") { $("#mapFallback").hidden = false; return; }
  map = L.map("leaflet", { zoomControl: false, attributionControl: true, scrollWheelZoom: false, tap: true })
    .setView([CFG.meet.lat, CFG.meet.lng], 17);
  L.control.zoom({ position: "bottomright" }).addTo(map);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  // Cuộn trang bằng một ngón, kéo bản đồ bằng hai ngón (tránh bị kẹt khi cuộn)
  map.dragging.disable(); if (L.Browser.mobile) map.touchZoom.enable();
  const el = map.getContainer();
  el.addEventListener("touchstart", e => { if (e.touches.length > 1) map.dragging.enable(); else map.dragging.disable(); }, { passive: true });
  renderMap();
}

$$(".seg-btn").forEach(b => b.addEventListener("click", () => {
  $$(".seg-btn").forEach(x => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", on); });
  state.park = b.dataset.park; state.routeMeta = ""; updateLinks(); go(0);
}));
$("#prevBtn").addEventListener("click", () => go(state.step - 1));
$("#nextBtn").addEventListener("click", () => go(state.step === 3 ? 0 : state.step + 1));

initMap();
