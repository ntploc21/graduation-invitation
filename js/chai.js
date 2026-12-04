/* Trang /spitfire/: bản đồ từ HCMUS tới MOO BEEF STEAK.
   Tuyến ô tô/xe máy lấy một lần từ máy chủ định tuyến OSM rồi lưu cố định, không gọi mạng khi chạy. */
const CHAI = {
  name: "MOO BEEF STEAK",
  lat: 10.7741553, lng: 106.6975717,
  mapsUrl: "https://maps.app.goo.gl/hdhiJstJYVW8BATX7",
  route: [
    [10.7628, 106.68241], [10.76283, 106.6825], [10.76288, 106.68264], [10.76341, 106.68251],
    [10.76407, 106.68225], [10.76479, 106.68197], [10.76507, 106.68185], [10.76523, 106.68185],
    [10.76528, 106.6819], [10.76537, 106.68193], [10.76543, 106.68194], [10.76549, 106.68193],
    [10.76556, 106.6819], [10.76611, 106.68241], [10.76811, 106.68429], [10.76833, 106.6845],
    [10.76841, 106.68457], [10.7698, 106.68588], [10.77003, 106.68609], [10.77039, 106.68643],
    [10.77048, 106.68652], [10.77115, 106.68715], [10.77126, 106.68721], [10.7714, 106.68734],
    [10.77192, 106.68784], [10.77242, 106.6883], [10.77269, 106.68856], [10.77335, 106.68918],
    [10.77346, 106.68926], [10.7737, 106.68931], [10.77373, 106.68951], [10.77399, 106.68976],
    [10.77419, 106.68995], [10.77477, 106.69051], [10.77491, 106.69064], [10.77541, 106.69113],
    [10.77589, 106.69155], [10.77608, 106.69173], [10.77652, 106.69214], [10.77702, 106.69261],
    [10.7774, 106.69313], [10.77648, 106.69412], [10.77496, 106.69581], [10.77479, 106.69599],
    [10.77475, 106.69628], [10.77406, 106.69704], [10.77397, 106.69714], [10.77422, 106.69752]
  ]
};

(function () {
  const from = [CFG.meet.lat, CFG.meet.lng], to = [CHAI.lat, CHAI.lng];
  const pts = [from, ...CHAI.route, to];
  $("#chaiMeta").textContent = `Khoảng ${km(polyLen(pts))} đi xe từ trường`;
  $("#chaiDir").href = "https://www.google.com/maps/dir/?api=1&travelmode=driving" +
    `&origin=${from[0]},${from[1]}&destination=${to[0]},${to[1]}`;
  $("#chaiPlace").href = CHAI.mapsUrl;

  const off = () => { $("#chaiOff").hidden = false; };
  if (typeof L === "undefined" || !navigator.onLine) return off();
  const m = L.map("chai", { zoomControl: false, attributionControl: true, scrollWheelZoom: false, dragging: true, touchZoom: true, tap: true });
  L.control.zoom({ position: "bottomright" }).addTo(m);
  let ok = 0, err = 0;
  const t = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(m);
  t.on("tileload", () => { ok++; $("#chaiOff").hidden = true; });
  t.on("tileerror", () => { err++; if (err >= 2 && err > ok) off(); });
  L.polyline(pts, { color: "#1f5ba8", weight: 5, opacity: .95, lineCap: "round", lineJoin: "round", className: "route" }).addTo(m);
  L.marker(from, { icon: pinIcon("🏫", "", "HCMUS") }).addTo(m);
  L.marker(to, { icon: pinIcon("🍽️", "", CHAI.name) }).addTo(m);
  m.fitBounds(L.latLngBounds(pts).pad(.12));
  addEventListener("online", () => { if (!$("#chaiOff").hidden) { ok = err = 0; t.redraw(); } });
})();
