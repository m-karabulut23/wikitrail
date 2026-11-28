const key = "wikitrail.session.v1";

export function validateSession(value) {
  const trail = value?.trail;
  const titleIsValid = (title) =>
    typeof title === "string" && title.length > 0 && title.length <= 300;
  if (
    !trail ||
    trail.version !== 1 ||
    typeof value.demoMode !== "boolean" ||
    !Array.isArray(trail.nodes) ||
    trail.nodes.length > 500 ||
    !Array.isArray(trail.edges) ||
    trail.edges.length > 5000 ||
    !Array.isArray(trail.history) ||
    trail.history.length > 10000 ||
    !trail.notes ||
    typeof trail.notes !== "object" ||
    Array.isArray(trail.notes)
  )
    throw Error("This is not a supported WikiTrail session.");
  const titles = new Set();
  for (const node of trail.nodes) {
    if (
      !titleIsValid(node.title) ||
      titles.has(node.title) ||
      (node.parent !== null && !titles.has(node.parent))
    )
      throw Error("The saved trail contains invalid articles.");
    titles.add(node.title);
  }
  if (
    (trail.current !== null && !titles.has(trail.current)) ||
    trail.history.some((title) => !titles.has(title)) ||
    (trail.nodes.length > 0 && trail.history.at(-1) !== trail.current) ||
    trail.edges.some((edge) => !titles.has(edge.from) || !titles.has(edge.to))
  )
    throw Error("The saved trail contains broken connections.");
  for (const [title, note] of Object.entries(trail.notes)) {
    if (!titles.has(title) || typeof note !== "string" || note.length > 10000)
      throw Error("The saved notes are invalid.");
  }
  return value;
}
export function saveSession(session, storage = localStorage) {
  storage.setItem(key, JSON.stringify(session));
}
export function loadSession(storage = localStorage) {
  const raw = storage.getItem(key);
  return raw ? validateSession(JSON.parse(raw)) : null;
}
