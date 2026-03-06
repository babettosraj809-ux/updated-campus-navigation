const fs = require("fs");
const path = require("path");

exports.getMapData = (req, res) => {
  try {

    const pointsPath = path.join(__dirname, "../data", "points.json");
    const linesPath = path.join(__dirname, "../data", "lines.json");
    const polygonsPath = path.join(__dirname, "../data", "polygons.json");

    const points = JSON.parse(fs.readFileSync(pointsPath));
    const lines = JSON.parse(fs.readFileSync(linesPath));
    const polygons = JSON.parse(fs.readFileSync(polygonsPath));

    res.json({
      points: points,
      lines: lines,
      polygons: polygons
    });

  } catch (error) {
    console.error("Error loading map data:", error);
    res.status(500).json({ error: "Failed to load map data" });
  }
};


