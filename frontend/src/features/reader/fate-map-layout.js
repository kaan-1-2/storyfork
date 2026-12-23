// Places the chapters of a story on a sky: one column for each choice made, endings last.

const COLUMN = 64;
const ROW = 46;
const MARGIN = 34;

function wobble(id, salt) {
  let hash = salt;
  for (const character of id) hash = (hash * 33 + character.charCodeAt(0)) % 10007;
  return hash / 10007 - 0.5;
}

export function layoutFateMap({ nodes, edges }) {
  const columns = new Map();
  for (const node of nodes) {
    if (!columns.has(node.depth)) columns.set(node.depth, []);
    columns.get(node.depth).push(node);
  }
  const tallest = Math.max(1, ...[...columns.values()].map((column) => column.length));
  const width = MARGIN * 2 + COLUMN * Math.max(0, ...columns.keys());
  const height = MARGIN * 2 + ROW * tallest;

  // Chapters are sorted by where their readers come from, so the lines cross less often.
  const placed = new Map();
  for (const depth of [...columns.keys()].sort((a, b) => a - b)) {
    const column = columns.get(depth).map((node) => {
      const parents = edges
        .filter((edge) => edge.to === node.id && placed.has(edge.from))
        .map((edge) => placed.get(edge.from).y);
      const pull = parents.length
        ? parents.reduce((sum, y) => sum + y, 0) / parents.length
        : height / 2;
      return { node, pull };
    });
    column.sort((a, b) => a.pull - b.pull);
    const gap = (height - MARGIN * 2) / column.length;
    column.forEach(({ node }, index) => {
      placed.set(node.id, {
        ...node,
        x: MARGIN + COLUMN * depth + wobble(node.id, 7) * 18,
        y: MARGIN + gap * (index + 0.5) + wobble(node.id, 91) * Math.min(gap * 0.4, 20),
      });
    });
  }

  return {
    width,
    height,
    nodes: [...placed.values()],
    edges: edges
      .filter((edge) => placed.has(edge.from) && placed.has(edge.to))
      .map((edge) => ({ ...edge, start: placed.get(edge.from), end: placed.get(edge.to) })),
  };
}

// The doors that the reader saw and did not open, latest first.
export function unopenedDoors({ nodes, edges }) {
  const chapters = new Map(nodes.map((node) => [node.id, node]));
  return edges
    .filter((edge) => {
      const from = chapters.get(edge.from);
      // The fork where the reader stands now is still open.
      const decided = edges.some((other) => other.from === edge.from && other.known);
      return from?.visited && decided && !edge.known && edge.label;
    })
    .map((edge) => ({
      id: edge.id,
      label: edge.label,
      chapter: chapters.get(edge.from).title,
      depth: chapters.get(edge.from).depth,
    }))
    .sort((a, b) => b.depth - a.depth);
}

export function mapSummary({ nodes }) {
  return {
    total: nodes.length,
    found: nodes.filter((node) => node.known).length,
    endings: nodes.filter((node) => node.isEnding).length,
    endingsFound: nodes.filter((node) => node.isEnding && node.known).length,
  };
}
