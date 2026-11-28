import test from "node:test";
import assert from "node:assert/strict";
import { emptyTrail, visit, goBack } from "../public/js/trail.js";
import { wikipedia, getArticle, searchArticles } from "../server/wikipedia.js";
import { createApp } from "../server/index.js";

test("branching, revisits and cycles preserve unique nodes and edges", () => {
  const trail = emptyTrail();
  visit(trail, "Earth");
  visit(trail, "Moon", "Earth");
  visit(trail, "Sun", "Earth");
  visit(trail, "Earth", "Moon");
  visit(trail, "Moon", "Earth");
  assert.equal(trail.nodes.length, 3);
  assert.equal(trail.edges.length, 3);
  assert.equal(trail.current, "Moon");
});
test("Wikipedia adapter normalizes article and search responses", async () => {
  const mock = (body) => async () => ({ ok: true, json: async () => body });
  assert.deepEqual(
    await getArticle(
      "earth",
      mock({ parse: { title: "Earth", text: "<p>Planet</p>" } }),
    ),
    { title: "Earth", html: "<p>Planet</p>" },
  );
  assert.deepEqual(
    await searchArticles("none", mock({ query: { search: [] } })),
    [],
  );
});
test("network failures, missing articles and rate limits give actionable errors", async () => {
  await assert.rejects(
    wikipedia({}, async () => {
      throw Error();
    }),
    /connection/,
  );
  await assert.rejects(
    wikipedia({}, async () => ({ ok: false, status: 429 })),
    /429/,
  );
  await assert.rejects(
    wikipedia({}, async () => ({
      ok: true,
      json: async () => ({ error: { code: "missingtitle" } }),
    })),
    /does not exist/,
  );
});
test("HTTP routes serve the app and handle empty input and upstream errors", async (t) => {
  const server = createApp({
    search: async () => [],
    article: async () => {
      throw Error("Offline");
    },
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(base)).status, 200);
  assert.equal((await fetch(base + "/api/search?q=")).status, 400);
  assert.deepEqual(
    await (await fetch(base + "/api/search?q=unknown")).json(),
    [],
  );
  assert.equal((await fetch(base + "/api/article?title=Earth")).status, 502);
  assert.equal((await fetch(base + "/missing")).status, 404);
});

test("Back retraces history without adding duplicate entries or erasing branches", () => {
  const trail = emptyTrail();
  visit(trail, "Earth");
  visit(trail, "Moon", "Earth");
  visit(trail, "Sun", "Moon");
  goBack(trail);
  assert.equal(trail.current, "Moon");
  assert.deepEqual(trail.history, ["Earth", "Moon"]);
  goBack(trail);
  goBack(trail);
  assert.equal(trail.current, "Earth");
  assert.deepEqual(trail.history, ["Earth"]);
  assert.equal(trail.nodes.length, 3);
  assert.equal(trail.edges.length, 2);
});
