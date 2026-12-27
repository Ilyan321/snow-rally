export interface RoutePoint { x: number; z: number }
export interface Route {
  points: RoutePoint[];
  distance: number;
  etaSeconds: number;
  offRoadTail: boolean;
}

interface Node { x: number; z: number; edges: Array<{ to: number; cost: number }> }

// A* over the road graph built from road polylines.
export class Gps {
  private nodes: Node[] = [];

  constructor(polylines: Array<Array<{ x: number; z: number }>>, closedFlags: boolean[]) {
    const addNode = (x: number, z: number) => {
      this.nodes.push({ x, z, edges: [] });
      return this.nodes.length - 1;
    };
    const connect = (a: number, b: number) => {
      if (a === b) return;
      const cost = Math.hypot(this.nodes[a].x - this.nodes[b].x, this.nodes[a].z - this.nodes[b].z);
      if (!this.nodes[a].edges.some((e) => e.to === b)) this.nodes[a].edges.push({ to: b, cost });
      if (!this.nodes[b].edges.some((e) => e.to === a)) this.nodes[b].edges.push({ to: a, cost });
    };
    polylines.forEach((line, lineIndex) => {
      const ids: number[] = [];
      let lastX = Infinity;
      let lastZ = Infinity;
      for (const p of line) {
        if (Math.hypot(p.x - lastX, p.z - lastZ) < 26 && ids.length > 0) continue;
        ids.push(addNode(p.x, p.z));
        lastX = p.x;
        lastZ = p.z;
      }
      for (let i = 0; i < ids.length - 1; i++) connect(ids[i], ids[i + 1]);
      if (closedFlags[lineIndex] && ids.length > 2) connect(ids[ids.length - 1], ids[0]);
    });
    // Intersections: connect nearby nodes from different roads.
    const cell = 30;
    const grid = new Map<string, number[]>();
    this.nodes.forEach((node, i) => {
      const key = `${Math.floor(node.x / cell)},${Math.floor(node.z / cell)}`;
      const list = grid.get(key) ?? [];
      list.push(i);
      grid.set(key, list);
    });
    this.nodes.forEach((node, i) => {
      const cx = Math.floor(node.x / cell);
      const cz = Math.floor(node.z / cell);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          for (const j of grid.get(`${cx + dx},${cz + dz}`) ?? []) {
            if (j <= i) continue;
            const other = this.nodes[j];
            if (Math.hypot(node.x - other.x, node.z - other.z) < 30) connect(i, j);
          }
        }
      }
    });
  }

  private nearest(x: number, z: number): number {
    let best = 0;
    let bestDist = Infinity;
    this.nodes.forEach((node, i) => {
      const d = Math.hypot(node.x - x, node.z - z);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    return best;
  }

  route(fromX: number, fromZ: number, toX: number, toZ: number): Route {
    const start = this.nearest(fromX, fromZ);
    const goal = this.nearest(toX, toZ);
    const goalNode = this.nodes[goal];
    const offRoadTail = Math.hypot(goalNode.x - toX, goalNode.z - toZ) > 34;

    const open = new Set<number>([start]);
    const cameFrom = new Map<number, number>();
    const gScore = new Map<number, number>([[start, 0]]);
    const heuristic = (i: number) => Math.hypot(this.nodes[i].x - goalNode.x, this.nodes[i].z - goalNode.z);
    const fScore = new Map<number, number>([[start, heuristic(start)]]);

    while (open.size > 0) {
      let current = -1;
      let bestF = Infinity;
      for (const i of open) {
        const f = fScore.get(i) ?? Infinity;
        if (f < bestF) { bestF = f; current = i; }
      }
      if (current === goal) break;
      open.delete(current);
      for (const edge of this.nodes[current].edges) {
        const tentative = (gScore.get(current) ?? Infinity) + edge.cost;
        if (tentative < (gScore.get(edge.to) ?? Infinity)) {
          cameFrom.set(edge.to, current);
          gScore.set(edge.to, tentative);
          fScore.set(edge.to, tentative + heuristic(edge.to));
          open.add(edge.to);
        }
      }
    }

    const ids: number[] = [goal];
    let cursor = goal;
    while (cursor !== start && cameFrom.has(cursor)) {
      cursor = cameFrom.get(cursor) as number;
      ids.unshift(cursor);
    }
    const points: RoutePoint[] = [{ x: fromX, z: fromZ }];
    for (const id of ids) points.push({ x: this.nodes[id].x, z: this.nodes[id].z });
    points.push({ x: toX, z: toZ });
    let distance = 0;
    for (let i = 1; i < points.length; i++) {
      distance += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
    }
    return { points, distance, etaSeconds: distance / 17, offRoadTail };
  }
}
