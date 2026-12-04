/* ===================== CONFIG ===================== */
// Thư mục gốc của site (trang con như /spitfire/ nằm trong thư mục khác), lấy từ đường dẫn của chính file này.
const BASE = new URL("../", document.currentScript.src).href;
const CFG = {
  timeLabel: "10:30 – 12:00",
  chatApp: "Messenger",
  startISO: "2026-12-06T10:30:00+07:00",
  endISO: "2026-12-06T12:00:00+07:00",
  venueName: "Trường Đại học Khoa học Tự nhiên – Cơ sở 1",
  venueAddress: "227 Nguyễn Văn Cừ, Phường Chợ Quán, TP.HCM",
  // Điểm Lộc đứng: phía trước toà I, giữa toà nhà và đường Nguyễn Văn Cừ (Lộc đã xác nhận trên bản đồ).
  meet: { lat: 10.7626681, lng: 106.68246, label: "Lộc ở đây!" },
  parking: {
    // Tuyến đi bộ lấy một lần từ máy chủ định tuyến OSM rồi lưu cố định, để chạy được khi không có mạng.
    nowzone: { lat: 10.7643404, lng: 106.6824603, name: "Nowzone", addr: "235 Nguyễn Văn Cừ",
    route: [
      [10.764267, 106.682268], [10.764249, 106.682275], [10.763544, 106.682554],
      [10.763515, 106.682469], [10.763487, 106.682396], [10.76288, 106.682637],
      [10.76285, 106.682551], [10.762831, 106.682499], [10.762801, 106.682412]
    ] },
    sphcm:   { lat: 10.761394,  lng: 106.6821834, name: "ĐH Sư phạm TP.HCM", addr: "280 An Dương Vương",
    // Lối đi thông giữa ĐH Sư phạm và KHTN (Lộc vẽ tay). Bản đồ định tuyến không biết lối này nên vẽ cố định.
    via: [
      [10.7614940, 106.6820561], [10.7616152, 106.6819783], [10.7616837, 106.6819569],
      [10.7618813, 106.6819113], [10.7620473, 106.6818335], [10.7621527, 106.6817745],
      [10.7622291, 106.6817262], [10.7623424, 106.6818791], [10.7624215, 106.6821098],
      [10.7624715, 106.6821393], [10.7626823, 106.6821178], [10.7627350, 106.6821715],
      [10.7627746, 106.6822466], [10.7627350, 106.6824075]
    ] }
  }
};

CFG.calTitle = "Lễ tốt nghiệp của Phước Lộc (HCMUS)";
CFG.calDetails = "Khung giờ nên tới: 10:30–12:00. Dress code thoải mái, không cần quà.";
// Trang con (vd. /spitfire/) khai báo window.PAGE trước khi nạp file này để đổi giờ và nội dung lịch.
Object.assign(CFG, window.PAGE || {});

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
const PRONOUNS = ["anh", "chị", "em", "bạn", "cô", "chú", "bác", "thầy", "dì", "cậu", "sếp"];
function guestFromHash() {
  let h = location.hash.slice(1);
  try { h = decodeURIComponent(h); } catch (e) { /* giữ nguyên */ }
  // "--" giữ lại một dấu gạch ngang thật (vd. CTIN--A → CTIN-A); các dấu - _ + . còn lại thành khoảng trắng
  h = h.replace(/--/g, "\u0001").replace(/[-_+.]+/g, " ").replace(/\u0001/g, "-")
    .replace(/[^\p{L}\p{N} -]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (!h || /^(map|card|contact)$/i.test(h)) return "";
  if (h !== h.toLowerCase()) return h; // người gửi đã viết hoa sẵn thì giữ nguyên
  return h.split(" ").map((w, i) =>
    i === 0 && PRONOUNS.includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)
  ).join(" ");
}
function renderGuest() {
  let name = guestFromHash();
  // Trang /spitfire/ có danh sách tên cho phép (guest-key.js); tên không có trong danh sách thì bỏ, hiện tên mặc định.
  if (name && window.GUEST_ALLOW && !guestAllowed(name)) name = "";
  $("#guestName").textContent = name || CFG.guestDefault || "bạn";
  // Câu "…, mọi người đến là vui rồi ạ": đổi "mọi người" theo đại từ ở đầu tên (anh/chị/em…); không có thì giữ nguyên.
  const gift = $("#giftWho");
  if (gift) {
    const t = name.toLowerCase().split(" ").slice(0, 2).find(w => PRONOUNS.includes(w));
    gift.textContent = t || "mọi người";
  }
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
    text: CFG.calTitle,
    dates: `${z(CFG.startISO)}/${z(CFG.endISO)}`,
    location: `${CFG.venueName}, ${CFG.venueAddress}`,
    details: CFG.calDetails + " Xem đường đi: " + location.href.split("#")[0]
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
const state = { park: "nowzone", step: 0, offline: !navigator.onLine };
let map, tiles, layers = [];
const net = { ok: 0, err: 0 };

const km = m => m >= 1000 ? (m / 1000).toFixed(1) + " km" : Math.round(m / 10) * 10 + " m";
function haversine(a, b) {
  const R = 6371000, r = x => x * Math.PI / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function pinIcon(html, cls = "", label = "") {
  const z = cls.includes("loc") ? 50 : 34;
  return L.divIcon({
    className: "",
    html: `<div class="pin ${cls}">${html}${label ? `<span class="pin-label">${label}</span>` : ""}</div>`,
    iconSize: [z, z], iconAnchor: [z / 2, z / 2]
  });
}
function polyLen(pts) {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += haversine({ lat: pts[i - 1][0], lng: pts[i - 1][1] }, { lat: pts[i][0], lng: pts[i][1] });
  return d;
}
// Cả hai tuyến đều là đường cố định, không gọi máy chủ định tuyến.
function walkPts(p) { return [[p.lat, p.lng], ...(p.via || p.route), [CFG.meet.lat, CFG.meet.lng]]; }

function steps() {
  const p = CFG.parking[state.park];
  const walk = `Khoảng ${km(polyLen(walkPts(p)))} đi bộ`;
  const sp = !!p.via;
  return [
    { t: "Tới khu Nguyễn Văn Cừ", x: `Trường ở ${CFG.venueAddress}. Mình gửi xe gần đó rồi đi bộ vào.`, m: "" },
    { t: `Gửi xe ở ${p.name}`, x: `${p.name}, ${p.addr}. Nhớ giữ kỹ vé xe nhé.`, m: "" },
    sp
      ? { t: "Đi qua lối thông giữa hai trường", x: "Từ ĐH Sư phạm, đi theo lối đi nhỏ thông sang Trường ĐH KHTN. Lộc đứng ở phía trước toà I, sát đường Nguyễn Văn Cừ.", m: walk }
      : { t: "Đi bộ tới trường", x: "Đi bộ tới Trường ĐH KHTN, 227 Nguyễn Văn Cừ. Lộc đứng ở phía trước toà I, sát đường Nguyễn Văn Cừ.", m: walk },
    sp
      ? { t: "Vào trường qua lối thông", x: "Qua lối thông, đi vào giữa Toà C và Toà B, xuống phía dưới.", m: "Bản đồ chuyển sang sơ đồ trong trường" }
      : { t: "Vào cổng chính", x: "Vào cổng chính trên đường Nguyễn Văn Cừ, đi thẳng là thấy cột cờ giữa sân trường.", m: "Bản đồ chuyển sang sơ đồ trong trường" },
    { t: "Gặp Lộc ở toà I", x: `Lộc đứng giữa toà I và đường Nguyễn Văn Cừ, gần chân cầu thang. Chưa thấy thì nhắn ${CFG.chatApp} hoặc gọi Lộc nhé!`, m: `${CFG.timeLabel} · Chủ Nhật 06.12` }
  ];
}

function clearLayers() { layers.forEach(l => map.removeLayer(l)); layers = []; }
const add = l => { l.addTo(map); layers.push(l); return l; };

function showView(v) {
  $("#leaflet").style.display = v === "osm" ? "block" : "none";
  $("#campus").hidden = v !== "campus";
  $("#outdoor").hidden = v !== "outdoor";
  $("#offNote").hidden = !(state.offline && v === "outdoor");
  if (v === "osm" && map) map.invalidateSize();
}

function renderMap() {
  const i = state.step;
  if (i >= 3) { showView("campus"); $("#campus").innerHTML = campusSVG(i, !!CFG.parking[state.park].via); return; }
  if (state.offline || !map) { showView("outdoor"); $("#outdoor").innerHTML = outdoorSVG(i, state.park); return; }
  showView("osm");
  const p = CFG.parking[state.park];
  clearLayers();
  const P = [p.lat, p.lng], M = [CFG.meet.lat, CFG.meet.lng];

  add(L.marker(P, { icon: pinIcon("🛵", "", p.name) }));
  if (i >= 2) {
    add(L.marker(M, { icon: pinIcon("", "loc", CFG.meet.label) }));
    add(L.polyline(walkPts(p), { color: "#1f5ba8", weight: 5, opacity: .95, lineCap: "round", className: "route" }));
  }

  const b = L.latLngBounds([P, M]);
  if (i === 0) map.flyToBounds(b.pad(.6), { duration: .8, maxZoom: 17 });
  else if (i === 1) map.flyTo(P, 18, { duration: .8 });
  else map.flyToBounds(b.pad(.4), { duration: .8, maxZoom: 19 });
}

/* ---------- Sơ đồ ngoài trường (SVG): dùng khi không có mạng hoặc bản đồ không tải được ---------- */
function outdoorSVG(i, key) {
  const nz = key === "nowzone", rt = "#1f5ba8";
  const pin = (x, y) => `<circle cx="${x}" cy="${y}" r="20" class="ring" fill="none" stroke="${rt}" stroke-width="3"/>
    <circle cx="${x}" cy="${y}" r="16" fill="#ffd666" stroke="#14305f" stroke-width="3"/>
    <text x="${x}" y="${y}" text-anchor="middle" dy=".35em" font-size="16">🛵</text>`;
  let s = `<svg viewBox="0 0 360 440" role="img" aria-label="Sơ đồ minh hoạ khu vực trường: đường Nguyễn Văn Cừ, Nowzone, ĐH Sư phạm, toà I">
  <rect width="360" height="440" fill="#eef3e4"/>
  <rect x="220" y="0" width="42" height="440" fill="#dfe4ee"/>
  <rect x="262" y="0" width="60" height="440" fill="#3a4a63"/>
  <line x1="292" y1="0" x2="292" y2="268" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="12 9"/>
    <text transform="translate(292 352) rotate(-90)" text-anchor="middle" dy=".35em" class="cm-g">ĐƯỜNG NGUYỄN VĂN CỪ</text>
  <rect x="14" y="110" width="206" height="220" rx="12" fill="#dff0d2" stroke="#14305f" stroke-width="2.5"/>
  <text x="26" y="136" class="cm-t" font-size="15">Trường ĐH KHTN</text>
  <text x="26" y="152" class="cm-s">227 Nguyễn Văn Cừ</text>
  ${bld(120, 22, 100, 42, "Nowzone", { fs: 13 })}
  ${bld(14, 350, 130, 70, "ĐH Sư phạm", { fs: 13 })}
  <rect x="108" y="326" width="30" height="28" fill="#ffe9a3" stroke="#14305f" stroke-width="2"/>
  <text x="144" y="343" class="cm-s">Lối thông</text>
  ${bld(150, 214, 62, 60, "TOÀ I", { fs: 15, fill: i >= 2 ? "#ffd666" : "#ffe9a3" })}`;
  if (i >= 2) {
    s += nz
      ? `<path d="M240,62 L240,222" class="route" fill="none" stroke="${rt}" stroke-width="5" stroke-linecap="round"/>`
      : `<path d="M172,376 L122,350 L122,296 L240,296 L240,266" class="route" fill="none" stroke="${rt}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  s += nz ? pin(240, 43) : pin(172, 394);
  if (i >= 2) {
    s += `<circle cx="240" cy="244" r="24" class="ring" fill="none" stroke="${rt}" stroke-width="3"/>
    <clipPath id="av2"><circle cx="240" cy="244" r="19"/></clipPath>
    <circle cx="240" cy="244" r="21" fill="#fff" stroke="${rt}" stroke-width="3"/>
    <image href="${BASE}assets/avatar.jpg?v=15" x="221" y="225" width="38" height="38" clip-path="url(#av2)" preserveAspectRatio="xMidYMid slice"/>
    <rect x="188" y="180" width="104" height="22" rx="11" fill="${rt}"/>
    <text x="240" y="195" text-anchor="middle" class="cm-l">📍 Lộc ở đây!</text>`;
  }
  return s + `</svg>`;
}

/* ---------- Sơ đồ trong trường (SVG, không theo tỉ lệ) ---------- */
function bld(x, y, w, h, label, o = {}) {
  const fill = o.fill || "#ffe9a3", fs = o.fs || 11;
  let g = `<rect x="${x + 3}" y="${y + 3}" width="${w}" height="${h}" rx="9" fill="#14305f" opacity=".85"/>`;
  g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${fill}" stroke="#14305f" stroke-width="2.5"/>`;
  const cx = x + w / 2, cy = y + h / 2;
  g += o.rot
    ? `<text transform="translate(${cx} ${cy}) rotate(-90)" text-anchor="middle" dy=".35em" class="cm-t" font-size="${fs}">${label}</text>`
    : `<text x="${cx}" y="${cy}" text-anchor="middle" dy=".35em" class="cm-t" font-size="${fs}">${label}</text>`;
  return g;
}
function campusSVG(i, fromWest) {
  const showPin = i >= 4;
  let s = `<svg viewBox="0 0 360 440" role="img" aria-label="Sơ đồ trong sân trường: cổng chính, cột cờ, toà I">
  <rect width="360" height="440" fill="#eef3e4"/>
  <rect x="162" y="70" width="36" height="342" rx="6" fill="#dfe4ee"/>
  <rect x="14" y="268" width="332" height="22" fill="#dfe4ee"/>
  <line x1="180" y1="76" x2="180" y2="408" stroke="#fff" stroke-width="2" stroke-dasharray="8 8"/>
  ${bld(24, 24, 312, 40, "Toà F", { fs: 14 })}
  ${bld(30, 98, 50, 150, "Toà C", { rot: true, fs: 12 })}
  ${bld(96, 98, 50, 150, "Toà B", { rot: true, fs: 12 })}
  ${bld(214, 98, 50, 150, "Toà A", { rot: true, fs: 12 })}
  ${bld(284, 98, 50, 150, "Toà E", { rot: true, fs: 12 })}
  ${bld(214, 318, 100, 50, "Giảng đường 1", { fs: 11 })}
  ${bld(214, 378, 100, 24, "Trung tâm Tin học", { fs: 9.5 })}
  ${bld(22, 310, 98, 56, "TOÀ I", { fs: 16, fill: showPin ? "#ffd666" : "#ffe9a3" })}
  <g class="stairs">${[0, 1, 2, 3].map(k => `<rect x="${33 + k * 2}" y="${367 + k * 4}" width="${30 - k * 4}" height="3.5" rx="1" fill="#14305f"/>`).join("")}</g>
  <circle cx="180" cy="236" r="15" fill="#cfe3c4" stroke="#14305f" stroke-width="2"/>
  <line x1="180" y1="250" x2="180" y2="214" stroke="#14305f" stroke-width="2.5"/>
  <path d="M181,214 h18 v11 h-18z" fill="#e0402f" stroke="#14305f" stroke-width="1.5"/>
  <text x="180" y="266" text-anchor="middle" class="cm-s">Cột cờ</text>
  <rect x="0" y="412" width="360" height="28" fill="#3a4a63"/>
  <line x1="0" y1="426" x2="360" y2="426" stroke="#fff" stroke-opacity=".5" stroke-dasharray="14 10"/>
  <rect x="158" y="402" width="7" height="14" rx="2" fill="#ffd666" stroke="#14305f" stroke-width="1.5"/>
  <rect x="195" y="402" width="7" height="14" rx="2" fill="#ffd666" stroke="#14305f" stroke-width="1.5"/>
  <text x="180" y="438" text-anchor="middle" class="cm-g">CỔNG CHÍNH</text>
  <text x="300" y="438" text-anchor="middle" class="cm-st">Đường Nguyễn Văn Cừ</text>
  <g transform="translate(338 86)"><circle r="11" fill="#fff" stroke="#14305f" stroke-width="1.5"/><path d="M0,-8 L4,4 L0,1 L-4,4z" fill="#e0402f"/></g>`;
  if (fromWest) {
    // Đi từ ĐH Sư phạm: vào từ phía tây, qua giữa Toà C và B, ra đường ngang, sang lối giữa rồi xuống toà I
    s += `<text x="6" y="75" class="cm-s">Lối từ ĐH Sư phạm</text>`;
    s += i === 3
      ? `<circle cx="6" cy="80" r="9" class="ring" fill="none" stroke="#1f5ba8" stroke-width="3"/>
         <path d="M6,80 L90,80 L90,279" class="route" fill="none" stroke="#1f5ba8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
         <path d="M82,271 L90,285 L98,271" fill="none" stroke="#1f5ba8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="M6,80 L90,80 L90,279 L158,279 L158,383 L122,383" class="route" fill="none" stroke="#1f5ba8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (i === 3) {
    s += `<circle cx="180" cy="410" r="12" class="ring" fill="none" stroke="#1f5ba8" stroke-width="3"/>
    <path d="M180,404 L180,300" class="route" fill="none" stroke="#1f5ba8" stroke-width="5" stroke-linecap="round"/>
    <path d="M172,308 L180,294 L188,308" fill="none" stroke="#1f5ba8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (i >= 4) {
    s += `${fromWest ? "" : `<path d="M180,408 L180,383 L118,383" class="route" fill="none" stroke="#1f5ba8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`}
    <circle cx="98" cy="383" r="19" class="ring" fill="none" stroke="#1f5ba8" stroke-width="3"/>
    <clipPath id="av"><circle cx="98" cy="383" r="16"/></clipPath>
    <circle cx="98" cy="383" r="18" fill="#fff" stroke="#1f5ba8" stroke-width="3"/>
    <image href="${BASE}assets/avatar.jpg?v=15" x="82" y="367" width="32" height="32" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>
    <rect x="124" y="354" width="80" height="20" rx="10" fill="#1f5ba8"/>
    <text x="164" y="368" text-anchor="middle" class="cm-l">📍 Lộc ở đây!</text>`;
  }
  return s + `</svg>`;
}

function updateStepText() {
  const S = steps(), s = S[state.step];
  $("#stepNo").textContent = state.step + 1;
  $("#stepTitle").textContent = s.t;
  $("#stepText").textContent = s.x;
  $("#stepMeta").textContent = s.m;
  $$("#dots i").forEach((d, k) => d.classList.toggle("on", k <= state.step));
  $("#prevBtn").disabled = state.step === 0;
  const last = state.step === S.length - 1;
  $("#nextBtn").textContent = last ? "↺ Xem lại" : "Tiếp →";
}

function updateLinks() {
  const p = CFG.parking[state.park];
  $("#dirBtn").href = "https://www.google.com/maps/dir/?api=1&travelmode=walking" +
    `&origin=${p.lat},${p.lng}&destination=${CFG.meet.lat},${CFG.meet.lng}`;
  $("#gmapBtn").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(CFG.venueName + " " + CFG.venueAddress);
}

function go(step) {
  state.step = Math.max(0, Math.min(4, step));
  updateStepText();
  renderMap();
}

function goOffline() { if (!state.offline) { state.offline = true; renderMap(); } }
function tryOnline() {
  if (!map || !state.offline) return;
  state.offline = false; net.ok = net.err = 0;
  tiles.redraw(); renderMap();
}

function initMap() {
  $("#dots").innerHTML = "<i></i><i></i><i></i><i></i><i></i>";
  updateLinks();
  updateStepText();
  if (typeof L !== "undefined") {
    map = L.map("leaflet", { zoomControl: false, attributionControl: true, scrollWheelZoom: false, dragging: true, touchZoom: true, tap: true })
      .setView([CFG.meet.lat, CFG.meet.lng], 17);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    // Ô bản đồ không tải được (mất mạng, sóng yếu, bị chặn) thì chuyển sang sơ đồ SVG.
    tiles.on("tileload", () => net.ok++);
    tiles.on("tileerror", () => { net.err++; if (net.err >= 2 && net.err > net.ok) goOffline(); });
  }
  renderMap();
}
addEventListener("offline", goOffline);
addEventListener("online", tryOnline);

$$(".seg-btn").forEach(b => b.addEventListener("click", () => {
  $$(".seg-btn").forEach(x => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", on); });
  state.park = b.dataset.park; updateLinks(); go(0);
}));
$("#prevBtn").addEventListener("click", () => go(state.step - 1));
$("#nextBtn").addEventListener("click", () => go(state.step === 4 ? 0 : state.step + 1));

initMap();

/* ===================== OFFLINE (service worker) ===================== */
if ("serviceWorker" in navigator) {
  addEventListener("load", () => navigator.serviceWorker.register(BASE + "sw.js").catch(() => {}));
}
