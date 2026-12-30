import test from "node:test";
import assert from "node:assert/strict";
import { inferredModel, matches, safe } from "../admin/photo";
test("model and brand boundaries", () => {
  assert.ok(matches("Intel", "i7-14700K", "Intel Core i7 14700K"));
  assert.ok(!matches("Intel", "i7-14700K", "Intel Core i7-14700KF"));
  assert.ok(!matches("AMD", "7800X3D", "Intel 7800X3D"));
  assert.equal(inferredModel("32GB DDR5-6000 memory kit"), "");
  assert.equal(inferredModel("Ryzen 7 7800X3D Processor"), "7800X3D");
});
test("unsafe image links rejected", () => {
  for (const url of [
    "http://example.com",
    "https://127.0.0.1",
    "https://user@domain.com",
    "file:///test",
    "https://example.com:8888",
  ])
    assert.throws(() => safe(url));
});
