// graphBuilder.js

/**
 * Build a graph from road LineString / MultiLineString features
 * Each node is "lng,lat" and edges store distances
 */
function buildGraph(lineFeatures) {
  const graph = {};

  lineFeatures.forEach(feature => {
    if (feature.geometry.type === "LineString" || feature.geometry.type === "MultiLineString") {
      const lines = feature.geometry.type === "LineString"
        ? [feature.geometry.coordinates]
        : feature.geometry.coordinates;

      lines.forEach(line => {
        for (let i = 0; i < line.length - 1; i++) {
          const a = line[i];
          const b = line[i + 1];

          const nodeA = `${a[0]},${a[1]}`;
          const nodeB = `${b[0]},${b[1]}`;

          const distance = Math.sqrt(
            (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
          );

          if (!graph[nodeA]) graph[nodeA] = {};
          if (!graph[nodeB]) graph[nodeB] = {};

          graph[nodeA][nodeB] = distance;
          graph[nodeB][nodeA] = distance;
        }
      });
    }
  });

  return graph;
}

/**
 * Snap a point [lng, lat] to the nearest road segment in lineFeatures
 * Returns [lng, lat] of closest point on road
 */
function snapPointToRoad(point, lineFeatures) {
  let closest = null;
  let minDist = Infinity;

  const [px, py] = point;

  lineFeatures.forEach(feature => {
    if (feature.geometry.type !== "LineString" && feature.geometry.type !== "MultiLineString") return;

    const lines = feature.geometry.type === "LineString"
      ? [feature.geometry.coordinates]
      : feature.geometry.coordinates;

    lines.forEach(line => {
      for (let i = 0; i < line.length - 1; i++) {
        const [x1, y1] = line[i];
        const [x2, y2] = line[i + 1];

        // Project point onto line segment
        const t = Math.max(0, Math.min(1, ((px - x1)*(x2 - x1) + (py - y1)*(y2 - y1)) / ((x2 - x1)**2 + (y2 - y1)**2)));
        const projX = x1 + t * (x2 - x1);
        const projY = y1 + t * (y2 - y1);

        const dist = Math.sqrt((px - projX)**2 + (py - projY)**2);
        if (dist < minDist) {
          minDist = dist;
          closest = [projX, projY];
        }
      }
    });
  });

  return closest;
}

module.exports = {
  buildGraph,
  snapPointToRoad
};



