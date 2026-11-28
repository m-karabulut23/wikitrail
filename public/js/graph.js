const ns = "http://www.w3.org/2000/svg";
function svgElement(tag, attributes) {
  const element = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attributes))
    element.setAttribute(key, value);
  return element;
}

export function renderGraph(svg, trail, open, zoom = 1) {
  svg.replaceChildren();
  const positions = new Map();
  const rows = new Map();
  // First-discovery parents form a stable layout; cross-links may still create cycles.
  for (const node of trail.nodes) {
    const depth = positions.has(node.parent)
      ? positions.get(node.parent).depth + 1
      : 0;
    const row = rows.get(depth) || 0;
    positions.set(node.title, {
      x: 120 + depth * 230,
      y: 65 + row * 90,
      depth,
    });
    rows.set(depth, row + 1);
  }
  const width = Math.max(900, ...[...positions.values()].map((p) => p.x + 130));
  const height = Math.max(300, ...[...positions.values()].map((p) => p.y + 65));
  svg.setAttribute("viewBox", `0 0 ${width / zoom} ${height / zoom}`);
  for (const edge of trail.edges) {
    const start = positions.get(edge.from),
      end = positions.get(edge.to);
    const middle = (start.x + end.x) / 2;
    svg.append(
      svgElement("path", {
        d: `M ${start.x} ${start.y} C ${middle} ${start.y}, ${middle} ${end.y}, ${end.x} ${end.y}`,
        class: "graph-edge",
      }),
    );
  }
  for (const node of trail.nodes) {
    const point = positions.get(node.title);
    const group = svgElement("g", {
      transform: `translate(${point.x},${point.y})`,
      class: `graph-node ${node.title === trail.current ? "active" : ""}`,
      role: "button",
      tabindex: "0",
      "aria-label": `Read ${node.title}`,
    });
    group.append(
      svgElement("rect", { x: -95, y: -23, width: 190, height: 46, rx: 23 }),
    );
    const label = svgElement("text", { "text-anchor": "middle", dy: "5" });
    label.textContent =
      node.title.length > 22 ? node.title.slice(0, 20) + "…" : node.title;
    const title = svgElement("title", {});
    title.textContent = node.title;
    group.append(label, title);
    group.addEventListener("click", () => open(node.title));
    group.addEventListener("keydown", (event) => {
      if (["Enter", " "].includes(event.key)) {
        event.preventDefault();
        open(node.title);
      }
    });
    svg.append(group);
  }
}
