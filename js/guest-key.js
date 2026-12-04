/* Kiểm tra tên khách có trong danh sách cho phép (chỉ trang /spitfire/ dùng).
   Danh sách chỉ lưu dạng băm (xem tools/build-spitfire-allow.mjs), không có tên thật trong repo.
   Đây chỉ là bộ lọc hiển thị, không phải bảo mật. */
var GUEST_PRON = ["anh", "chi", "em", "ban", "co", "chu", "bac", "thay", "di", "cau", "sep"];

// "Nguyễn Văn A" -> "nguyen van a" (bỏ dấu, chữ thường, chỉ giữ a-z 0-9)
function guestNorm(s) {
  return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
// Tên người dùng gõ trong link: bỏ đại từ ở đầu ("anh Bình" -> ["binh"])
function guestTokens(s) {
  const t = guestNorm(s).split(" ").filter(Boolean);
  if (t.length > 2 && t[0] === "nguoi" && GUEST_PRON.indexOf(t[1]) >= 0) t.splice(0, 2); // "người anh Tass"
  else if (t.length > 1 && GUEST_PRON.indexOf(t[0]) >= 0) t.shift();
  return t;
}
// cyrb53, đủ để so khớp, không dùng cho bảo mật
function guestHash(str, salt) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  const s = salt + ":" + str;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
function guestAllowed(name) {
  const A = window.GUEST_ALLOW;
  if (!A) return true;
  const t = guestTokens(name);
  return t.length > 0 && A.keys.indexOf(guestHash(t.join(" "), A.salt)) >= 0;
}
