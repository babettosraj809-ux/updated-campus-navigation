const MAP_API = "http://localhost:3000/api/map-data";
const PATH_API = "http://localhost:3000/api/shortest-path";

let map;
let polygonLayer;
let lineLayer;
let pointLayer;
let routeLine;
let startMarker;
let endMarker;

let locationNames = [];

/* =========================
MAP INITIALIZATION
========================= */

function initMap(){

map = L.map("map").setView([12.7505,80.1998],17);

L.tileLayer(
"https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
{
attribution:"© OpenStreetMap"
}).addTo(map);

loadMap();

}

/* =========================
LOAD MAP DATA
========================= */

async function loadMap(){

try{

const res = await fetch(MAP_API);
const data = await res.json();

polygonLayer = L.geoJSON(data.polygons,{
style:{
color:"#000",
weight:2,
fillOpacity:0.05
}
}).addTo(map);

lineLayer = L.geoJSON(data.lines,{
style:{
color:"#0d47a1",
weight:3
}
}).addTo(map);

pointLayer = L.geoJSON(data.points,{

pointToLayer:(feature,latlng)=>L.marker(latlng),

onEachFeature:(feature,layer)=>{

const name = feature.properties?.name;

if(name){
locationNames.push(name);
if(feature.properties.floors) {
            layer.bindTooltip(`${name} (Click for Floors)`);
            layer.on("click", () => openFloorPlan(name, feature.properties.floors));
        } else {
            layer.bindPopup(name);
        }
}

}

}).addTo(map);

// Save points globally so navigate() can find them without refetching from map API
window.cachedMapPoints = data.points;

map.fitBounds(polygonLayer.getBounds());

}catch(error){

console.error("Error loading map:",error);

}

}

/* =========================
NAVIGATE FUNCTION
========================= */

async function navigate(){

const fromName=document.getElementById("from").value.trim();
const toName=document.getElementById("to").value.trim();

const resultDiv=document.getElementById("result");

if(!fromName||!toName){

resultDiv.innerHTML="❌ Enter both locations";
return;

}

try{

const res=await fetch(PATH_API,{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
startName:fromName,
endName:toName
})
});

const data=await res.json();

if(!data.path||data.path.length===0){

resultDiv.innerHTML="❌ Route not found";
return;

}

if(routeLine)map.removeLayer(routeLine);
if(startMarker)map.removeLayer(startMarker);
if(endMarker)map.removeLayer(endMarker);

routeLine=L.polyline(
data.path.map(coord=>[coord[1],coord[0]]),
{weight:5,color:"red"}
).addTo(map);

// Find original features to get floor data
const startFeature = window.cachedMapPoints?.features?.find(f => f.properties.name === fromName);
const endFeature = window.cachedMapPoints?.features?.find(f => f.properties.name === toName);

startMarker=L.marker([data.startPoint[1],data.startPoint[0]])
.addTo(map)

// Bind tooltip or popups depending on whether it has floor data
if(startFeature && startFeature.properties.floors) {
    startMarker.bindTooltip(`Start: ${fromName} (Click for Floors)`);
    startMarker.on("click", () => openFloorPlan(fromName, startFeature.properties.floors));
} else {
    startMarker.bindPopup(`Start: ${fromName}`).openPopup();
}

endMarker=L.marker([data.endPoint[1],data.endPoint[0]])
.addTo(map)

if(endFeature && endFeature.properties.floors) {
    endMarker.bindTooltip(`End: ${toName} (Click for Floors)`);
    endMarker.on("click", () => openFloorPlan(toName, endFeature.properties.floors));
} else {
    endMarker.bindPopup(`End: ${toName}`);
}

map.fitBounds(routeLine.getBounds());

const distanceMeters=data.totalDistance*111000;

const walkingSpeed=1.4;

const seconds=distanceMeters/walkingSpeed;

const mins=Math.floor(seconds/60);

resultDiv.innerHTML=
`Distance: ${Math.round(distanceMeters)} meters<br>
Estimated Time: ${mins} minutes`;

}catch(error){

console.error(error);
resultDiv.innerHTML="Error calculating route";

}

}

/* =========================
POPULATE DROPDOWNS
========================= */

let allLocations = [];

async function populateDropdowns(){
try{
const res=await fetch(MAP_API);
const data=await res.json();
allLocations=data.points.features.map(f=>f.properties.name).filter(n=>n).sort();

setupAutocomplete("from", "from-suggestions");
setupAutocomplete("to", "to-suggestions");

}catch(err){
console.error("Error populating dropdowns:",err);
}
}

function setupAutocomplete(inputId, listId) {
    const input = document.getElementById(inputId);
    const list = document.getElementById(listId);
    if (!input || !list) return;

    input.addEventListener("focus", () => {
        renderSuggestions(allLocations, list, input);
    });

    input.addEventListener("input", () => {
        const query = input.value.toLowerCase();
        const filtered = allLocations.filter(loc => loc.toLowerCase().includes(query));
        renderSuggestions(filtered, list, input);
    });

    document.addEventListener("mousedown", (e) => {
        if (!input.contains(e.target) && !list.contains(e.target)) {
            list.style.display = "none";
        }
    });
}

function renderSuggestions(items, listElem, inputElem) {
    listElem.innerHTML = "";
    if (items.length === 0) {
        listElem.style.display = "none";
        return;
    }
    items.forEach(item => {
        const li = document.createElement("li");
        li.textContent = item;
        li.addEventListener("mousedown", () => {
            inputElem.value = item;
            listElem.style.display = "none";
        });
        listElem.appendChild(li);
    });
    listElem.style.display = "block";
}

/* =========================
PAGE LOAD
========================= */

window.onload=()=>{

if(document.getElementById("map")){
initMap();
}

populateDropdowns();

const params=new URLSearchParams(window.location.search);

const from=params.get("from");
const to=params.get("to");

if(from&&to){

document.getElementById("from").value=from;
document.getElementById("to").value=to;

setTimeout(()=>navigate(),1000);

}

};

/* =========================
INDEX PAGE BUTTONS
========================= */

const navigateBtn=document.getElementById("navigateBtn");

if(navigateBtn){

navigateBtn.addEventListener("click",()=>{

const from=document.getElementById("from").value;
const to=document.getElementById("to").value;

window.location.href=
`map.html?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

});

}

function openMap(){

window.location.href="map.html";

}

/* =========================
GO BACK
========================= */

function goBack(){

window.location.href="index.html";

}

/* =========================
SLIDESHOW
========================= */

const slides=document.querySelectorAll(".slide");

let currentSlide=0;

function showNextSlide(){

slides[currentSlide].classList.remove("active");

currentSlide=(currentSlide+1)%slides.length;

slides[currentSlide].classList.add("active");

}

if(slides.length>0){
setInterval(showNextSlide,8000);
}

/* =========================
RADIAL MENU
========================= */

const radialMenu=document.getElementById("radialMenu");
const menuToggle=document.getElementById("menuToggle");

if(menuToggle){

menuToggle.addEventListener("click",()=>{
radialMenu.classList.toggle("active");
});

}







/* =========================
/* =========================
FLOOR PLAN MODAL
========================= */
let floorMapInstance = null;
let currentFloorLayer = null;

let currentFloorsData = null;
let currentFloorKeys = [];
let currentFloorIndex = 0;

function openFloorPlan(buildingName, floorsData) {
    const modal = document.getElementById("floorPlanModal");
    if(!modal) return;
    
    document.getElementById("modalTitle").textContent = buildingName;
    
    currentFloorsData = floorsData;
    currentFloorKeys = Object.keys(floorsData).sort((a, b) => {
        if (a === 'gf') return -1;
        if (b === 'gf') return 1;
        return a.localeCompare(b);
    });
    
    currentFloorIndex = 0; // Default to Ground Floor (as it's first)
    
    modal.style.display = "block";
    
    if(!floorMapInstance) {
        floorMapInstance = L.map('floorMap', {
            crs: L.CRS.Simple,
            minZoom: -2
        });
    }

    updateFloorView();
    
    setTimeout(() => {
        floorMapInstance.invalidateSize();
        updateFloorView();
    }, 100);
}

function updateFloorView() {
    if (currentFloorKeys.length === 0) return;

    const key = currentFloorKeys[currentFloorIndex];
    
    const floorNames = {
        'gf': 'Ground Floor',
        'f1': 'First Floor',
        'f2': 'Second Floor',
        'f3': 'Third Floor'
    };
    
    let keyName = floorNames[key] || key.toUpperCase();
    
    document.getElementById("currentFloorLabel").textContent = keyName;
    
    document.getElementById("prevFloorBtn").disabled = (currentFloorIndex === 0);
    document.getElementById("nextFloorBtn").disabled = (currentFloorIndex === currentFloorKeys.length - 1);
    
    showFloor(currentFloorsData[key]);
}

function navigateFloor(direction) {
    const newIndex = currentFloorIndex + direction;
    if (newIndex >= 0 && newIndex < currentFloorKeys.length) {
        currentFloorIndex = newIndex;
        updateFloorView();
    }
}

function showFloor(geoJsonData) {
    if(!floorMapInstance) return;
    
    if(currentFloorLayer) {
        floorMapInstance.removeLayer(currentFloorLayer);
    }
    
    currentFloorLayer = L.geoJSON(geoJsonData, {
        style: {
            color: "#3b82f6",
            weight: 2,
            fillOpacity: 0.1
        },
        onEachFeature: (feature, layer) => {
            if(feature.properties.Name) {
                layer.bindTooltip(feature.properties.Name, {permanent: true, direction: "center", className: "floor-tooltip"}).openTooltip();
            }
        }
    }).addTo(floorMapInstance);
    
    floorMapInstance.fitBounds(currentFloorLayer.getBounds(), {padding: [20, 20]});
}

function closeFloorPlan() {
    const modal = document.getElementById("floorPlanModal");
    if(modal) modal.style.display = "none";
}
