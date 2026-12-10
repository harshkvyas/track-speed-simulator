import { prepareCircuit, simulate } from "./model.mjs";

const form = document.querySelector("form");
const status = document.querySelector("#status");
const results = document.querySelector(".results");
const circuitIds = ["monza", "silverstone", "suzuka"];
const circuitLoads = new Map();

function loadCircuit(id) {
  if (!circuitIds.includes(id)) throw new Error("Invalid circuit.");
  if (!circuitLoads.has(id)) {
    circuitLoads.set(id, fetch(new URL(`./data/${id}.geojson`, import.meta.url))
      .then(response => {
        if (!response.ok) throw new Error("The circuit trace could not load.");
        return response.json();
      })
      .then(data => prepareCircuit(data.features[0]))
      .catch(error => { circuitLoads.delete(id); throw error; }));
  }
  return circuitLoads.get(id);
}

function showLap({ length, seconds, peakKph, averageKph, samples }) {
  const tenths = Math.round(seconds * 10);
  const metrics = [
    ["Estimated lap", `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, "0")}`],
    ["Peak speed", `${Math.round(peakKph)} km/h`],
    ["Average speed", `${Math.round(averageKph)} km/h`],
    ["Modeled distance", `${(length / 1000).toFixed(2)} km`],
  ];
  results.querySelector("dl").innerHTML = metrics.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("");
  const minimum = Math.min(...samples.map(sample => sample.kph));
  const minX = Math.min(...samples.map(sample => sample.x));
  const maxX = Math.max(...samples.map(sample => sample.x));
  const minY = Math.min(...samples.map(sample => sample.y));
  const maxY = Math.max(...samples.map(sample => sample.y));
  const scale = Math.min(290 / (maxX - minX), 206 / (maxY - minY));
  const px = x => 160 + (x - (minX + maxX) / 2) * scale;
  const py = y => 117 - (y - (minY + maxY) / 2) * scale;
  document.querySelector("#map").innerHTML = samples.slice(0, -1).map(({ x, y, kph }, i) => {
    const next = samples[i + 1];
    const hue = 186 - 141 * (kph - minimum) / Math.max(1, peakKph - minimum);
    return `<line x1="${px(x)}" y1="${py(y)}" x2="${px(next.x)}" y2="${py(next.y)}" stroke="hsl(${hue} 74% 60%)" stroke-width="5" stroke-linecap="round"/>`;
  }).join("");
  document.querySelector("#low").textContent = `${Math.round(minimum)} km/h`;
  document.querySelector("#high").textContent = `${Math.round(peakKph)} km/h`;

  const ceiling = Math.ceil(peakKph / 50) * 50;
  const speedY = kph => 204 - 174 * kph / ceiling;
  const distanceX = metres => 41 + 346 * metres / length;
  const ticks = Array.from({length: ceiling / 50 + 1}, (_, i) => i * 50);
  document.querySelector("#profile").innerHTML = ticks.map(kph => {
    const y = speedY(kph);
    return `<line x1="41" y1="${y}" x2="387" y2="${y}" stroke="#454d45"/><text x="34" y="${y + 4}" text-anchor="end">${kph}</text>`;
  }).join("") + [0, .25, .5, .75, 1].map(fraction =>
    `<text x="${distanceX(fraction * length)}" y="225" text-anchor="middle">${(fraction * length / 1000).toFixed(1)}</text>`
  ).join("") + `<text x="4" y="13">km/h</text><polyline fill="none" stroke="#deea9e" stroke-width="2.5" points="${
    samples.map(sample => `${distanceX(sample.distance)},${speedY(sample.kph)}`).join(" ")
  }"/>`;
  results.hidden = false;
}

async function run() {
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const parameters = Object.fromEntries(["gripG", "acceleration", "braking", "topKph"].map(key => [key, Number(data.get(key))]));
  const button = form.querySelector("button");
  button.disabled = true;
  status.textContent = "Calculating lap…";
  try {
    const lap = simulate(await loadCircuit(data.get("track")), parameters);
    showLap(lap);
    status.textContent = "";
  } catch (error) {
    results.hidden = true;
    status.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

form.addEventListener("submit", event => { event.preventDefault(); void run(); });
void run();
