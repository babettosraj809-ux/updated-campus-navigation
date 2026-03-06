// controllers/pathController.js

const fs = require("fs");
const path = require("path");
const { buildGraph, snapPointToRoad } = require("../utils/graphBuilder");
const dijkstra = require("../utils/dijkstra");

/**
 * Finds the nearest node in the graph to a given point [lng, lat]
 */
function findNearestNode(graph, point) {
  let minDist = Infinity;
  let nearestNode = null;

  for (let node in graph) {
    const [lng, lat] = node.split(",").map(Number);
    const dist = Math.sqrt(
      Math.pow(lng - point[0], 2) +
      Math.pow(lat - point[1], 2)
    );

    if (dist < minDist) {
      minDist = dist;
      nearestNode = node;
    }
  }

  return nearestNode;
}

/**
 * GET / POST handler to compute shortest path
 */
exports.getShortestPath = (req, res) => {
  try {
    const { startName, endName } = req.body;

    if (!startName || !endName) {
      return res.status(400).json({ error: "Start and End locations required" });
    }

    // Load points and lines
    const pointsPath = path.join(__dirname, "../data", "points.json");
    const linesPath = path.join(__dirname, "../data", "lines.json");

    const pointsData = JSON.parse(fs.readFileSync(pointsPath));
    const linesData = JSON.parse(fs.readFileSync(linesPath));

    const points = pointsData.features;

    // Find building coordinates by name
    const startPointFeature = points.find(
      p => p.properties?.name?.toLowerCase() === startName.toLowerCase()
    );
    const endPointFeature = points.find(
      p => p.properties?.name?.toLowerCase() === endName.toLowerCase()
    );

    if (!startPointFeature || !endPointFeature) {
      return res.status(400).json({ error: "Location not found" });
    }

    const startCoords = startPointFeature.geometry.coordinates;
    const endCoords = endPointFeature.geometry.coordinates;

    // Build road graph
    const graph = buildGraph(linesData.features);

    // Snap start and end points to nearest road
    const snappedStart = snapPointToRoad(startCoords, linesData.features);
    const snappedEnd = snapPointToRoad(endCoords, linesData.features);

    // Find nearest graph node to snapped points
    const startNode = findNearestNode(graph, snappedStart);
    const endNode = findNearestNode(graph, snappedEnd);

    if (!startNode || !endNode) {
      return res.status(500).json({ error: "Road nodes not found" });
    }

    // Run Dijkstra
    const { previous, distances } = dijkstra(graph, startNode, endNode);

    if (!distances || distances[endNode] === Infinity) {
      return res.status(400).json({ error: "No path found" });
    }

    // Build path coordinates
    const pathNodes = [];
    let current = endNode;
    while (current) {
      pathNodes.unshift(current.split(",").map(Number));
      current = previous[current];
    }

    // Respond with path data
    res.json({
      path: pathNodes,
      startPoint: snappedStart,
      endPoint: snappedEnd,
      totalDistance: distances[endNode]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to compute path" });
  }
};





