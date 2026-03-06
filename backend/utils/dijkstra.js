function dijkstra(graph, startNodeId, endNodeId) {
  const distances = {};
  const previous = {};
  const visited = new Set();

  for (const node in graph) distances[node] = Infinity;
  distances[startNodeId] = 0;

  while (true) {
    let closestNode = null;
    let shortestDistance = Infinity;

    for (const node in distances) {
      if (!visited.has(node) && distances[node] < shortestDistance) {
        shortestDistance = distances[node];
        closestNode = node;
      }
    }

    if (closestNode === null) break;
    if (closestNode === endNodeId) break;

    visited.add(closestNode);

    const neighbors = graph[closestNode];

    for (const neighbor in neighbors) {
      const newDistance = distances[closestNode] + neighbors[neighbor];
      if (newDistance < distances[neighbor]) {
        distances[neighbor] = newDistance;
        previous[neighbor] = closestNode;
      }
    }
  }

  return { previous, distances };
}

module.exports = dijkstra;



