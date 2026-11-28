export function emptyTrail() {
  return {
    version: 1,
    nodes: [],
    edges: [],
    current: null,
    history: [],
    notes: {},
  };
}

export function visit(trail, title, parent = null) {
  if (!trail.nodes.some((node) => node.title === title))
    trail.nodes.push({ title, parent });
  // A revisit can add a relationship, but never duplicates a node or edge.
  if (
    parent &&
    parent !== title &&
    !trail.edges.some((edge) => edge.from === parent && edge.to === title)
  ) {
    trail.edges.push({ from: parent, to: title });
  }
  if (trail.current !== title) trail.history.push(title);
  trail.current = title;
  return trail;
}

export function goBack(trail) {
  if (trail.history.length < 2) return trail;
  trail.history.pop();
  trail.current = trail.history.at(-1);
  return trail;
}
