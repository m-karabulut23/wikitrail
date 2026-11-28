import test from "node:test";
import assert from "node:assert/strict";
import { emptyTrail, visit } from "../public/js/trail.js";
import {
  validateSession,
  saveSession,
  loadSession,
} from "../public/js/storage.js";

test("session round trip preserves branches, history and notes", () => {
  const trail = emptyTrail();
  visit(trail, "Earth");
  visit(trail, "Moon", "Earth");
  trail.notes.Moon = "Compare the lunar surface.";
  const storage = {
    setItem: (_, value) => {
      storage.value = value;
    },
    getItem: () => storage.value,
  };
  saveSession({ trail, demoMode: true }, storage);
  assert.deepEqual(loadSession(storage), { trail, demoMode: true });
});
test("reject corrupt files, dangling edges, duplicate nodes and broken parents", () => {
  assert.throws(() => validateSession({}));
  const session = { trail: emptyTrail(), demoMode: false };
  visit(session.trail, "Earth");
  session.trail.edges.push({ from: "Earth", to: "Missing" });
  assert.throws(() => validateSession(session));
  session.trail.edges = [];
  session.trail.nodes.push({ title: "Earth", parent: null });
  assert.throws(() => validateSession(session));
  session.trail.nodes[1] = { title: "Moon", parent: "Missing" };
  assert.throws(() => validateSession(session));
});
test("storage failures propagate so UI can offer export instead", () => {
  assert.throws(
    () =>
      saveSession(
        {},
        {
          setItem: () => {
            throw Error("Quota");
          },
        },
      ),
    /Quota/,
  );
});
