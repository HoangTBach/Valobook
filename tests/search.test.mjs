import { test } from "node:test";
import assert from "node:assert/strict";
import { createSearch, remember, normalize } from "../src/utils/search.ts";
import { storage, readList } from "../src/utils/storage.ts";

const sample = [
  { label: "Sova · Ascent · A Site", kind: "Lineup", keywords: "Recon Bolt" },
  { label: "Sova", kind: "Đặc vụ" },
  { label: "Killjoy", kind: "Đặc vụ", keywords: "kj" },
  { label: "Bản đồ", kind: "Điều hướng" },
  {
    label: "Brimstone · Haven · Mid Courtyard",
    kind: "Lineup",
    keywords: "B Default",
  },
  {
    label: "Brimstone · Haven · C Long",
    kind: "Lineup",
    keywords: "C Default",
  },
  { label: "Haven", kind: "Bản đồ" },
];
const find = createSearch(sample);
const labels = (q) => find(q).flatMap((g) => g.items.map((i) => i.label));

test("Để trống ô tìm kiếm không trả danh sách map", () => {
  assert.deepEqual(find("  "), []);
  assert.deepEqual(find("..."), []);
});
test("Ưu tiên tên chính xác và nhóm kết quả", () => {
  assert.deepEqual(labels("sOvA"), ["Sova", "Sova · Ascent · A Site"]);
  assert.deepEqual(
    find("Haven").map((g) => g.kind),
    ["Bản đồ", "Lineup"],
  );
  assert.deepEqual(labels("không có kết quả xyz"), []);
});
test("Tìm bằng tên viết tắt, tiếng Việt không dấu, kỹ năng và vị trí", () => {
  assert.equal(normalize("  BẢN  ĐỒ "), "ban do");
  assert.equal(labels("ban do")[0], "Bản đồ");
  assert.deepEqual(labels("KJ"), ["Killjoy"]);
  assert.deepEqual(labels("recon bolt"), ["Sova · Ascent · A Site"]);
  assert.deepEqual(labels("brim haven c"), ["Brimstone · Haven · C Long"]);
});
test("Lịch sử giữ 5 đường dẫn khác nhau, mục vừa chọn lên đầu", () => {
  let paths = [];
  for (const n of [1, 2, 3, 4, 5, 6, 2]) paths = remember(paths, "/" + n);
  assert.deepEqual(paths, ["/2", "/6", "/5", "/4", "/3"]);
});
test("Xử lý dữ liệu hỏng và trường hợp localStorage không dùng được", () => {
  assert.deepEqual(readList("x["), []);
  assert.deepEqual(readList('["/maps",null,10]'), ["/maps"]);
  const local = storage("test");
  local.write('["/saved"]');
  assert.deepEqual(readList(local.read()), ["/saved"]);
});
