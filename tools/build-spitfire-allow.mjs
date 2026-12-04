// Tạo js/spitfire-allow.js (danh sách tên dạng băm) từ file tên nằm ngoài repo.
// Dùng: node tools/build-spitfire-allow.mjs [file-tên]   (mặc định ~/hcmus/spitfire-members.txt)
// Mỗi dòng một người. Dùng "|" để thêm tên gọi khác: "Vincent Nguyen | Vinh | Vinh Nguyen".
// Với mỗi tên: tên đầy đủ và tên đảo ngược đều hợp lệ. Từ đầu tiên của tên đầu tiên (tên gọi) cũng hợp lệ.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = process.argv[2] || path.join(os.homedir(), "hcmus", "spitfire-members.txt");
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, "js/guest-key.js"), "utf8"), ctx);
const SALT = "spitfire-2026";

const keys = new Set();
for (const line of fs.readFileSync(src, "utf8").split("\n")) {
  const aliases = line.split("|").map(s => ctx.guestNorm(s)).filter(Boolean);
  aliases.forEach((a, i) => {
    const t = a.split(" ");
    keys.add(t.join(" "));
    keys.add([...t].reverse().join(" "));
    if (i === 0 && t.length > 1) keys.add(t[0]);
  });
}
const hashed = [...keys].map(k => ctx.guestHash(k, SALT)).sort();
fs.writeFileSync(path.join(root, "js/spitfire-allow.js"),
  `/* Danh sách tên được phép (đã băm). Tạo bằng tools/build-spitfire-allow.mjs, đừng sửa tay. */\nwindow.GUEST_ALLOW = ${JSON.stringify({ salt: SALT, keys: hashed })};\n`);
console.log(`${hashed.length} keys from ${src}`);
