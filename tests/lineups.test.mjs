import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  emptyFilters,
  matchesFilters,
  paginate,
} from "../src/utils/lineups.ts";
import { lineupSearch } from "../src/utils/search.ts";
import data from "../src/data/lineups.json" with { type: "json" };

test("Dữ liệu và tài nguyên của 36 lineup", () => {
  assert.equal(data.length, 36);
  for (const key of ["id", "slug"])
    assert.equal(new Set(data.map((l) => l[key])).size, data.length);
  for (const l of data) {
    for (const [dir, id] of [
      ["maps", l.mapSlug],
      ["portraits", l.agentSlug],
      ["agents", l.agentSlug],
    ]) {
      const path = "public/images/" + dir + "/" + id + ".webp";
      assert.ok(existsSync(path), path);
    }
  }
});
test("Kết quả theo từ khóa, tên viết tắt, vị trí và kỹ năng", () => {
  assert.equal(data.filter(lineupSearch("Sova")).length, 7);
  assert.equal(data.filter(lineupSearch("kayo")).length, 5);
  assert.equal(data.filter(lineupSearch("KAY/O")).length, 5);
  assert.deepEqual(
    data.filter(lineupSearch("brim haven c long")).map((x) => x.id),
    ["16"],
  );
  assert.equal(
    data.filter(lineupSearch("quet a site truoc khi vao")).length,
    1,
  );
  assert.equal(data.filter(lineupSearch("....")).length, 0);
  assert.equal(data.filter(lineupSearch("  ")).length, 36);
});
test("Kết hợp các bộ lọc", () => {
  const filter = (criteria) =>
    data.filter((item) =>
      matchesFilters(item, { ...emptyFilters, ...criteria }),
    );
  assert.equal(filter({ map: "Ascent" }).length, 5);
  assert.deepEqual(
    filter({
      map: "Ascent",
      agent: "Sova",
      skill: "Recon Bolt",
      site: "B",
      side: "def",
    }).map((x) => x.id),
    ["31"],
  );
  assert.equal(filter({ map: "Ascent", agent: "Fade" }).length, 0);
});
test("Phân trang, giới hạn sau khi bỏ lưu và tập rỗng", () => {
  const grid = paginate(data, "grid", 1),
    list = paginate(data, "list", 5);
  assert.deepEqual([grid.first, grid.last, grid.pages], [1, 6, 6]);
  assert.deepEqual([list.first, list.last, list.pages], [33, 36, 5]);
  assert.equal(paginate(data.slice(0, 6), "grid", 2).page, 1);
  assert.deepEqual(paginate([], "grid", 1), {
    first: 0,
    last: 0,
    items: [],
    total: 0,
    pages: 0,
    page: 1,
  });
});
