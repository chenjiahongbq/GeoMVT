const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const tracks = $("#tracks");
const motion = $("#motion");
const play = $("#play");
const views = [...all("canvas")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let dataset = "dexycb";
let column = 1;
let poster;

function select(key, value) {
  all("[data-" + key + "]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset[key] === value));
  });
}

// Each comparison video has a 100 px title strip above four 768 px rows.
function draw() {
  const source = tracks.readyState >= 2 ? tracks : poster;
  if (!source || (source === poster && !poster.naturalWidth)) return;
  const width = (source.videoWidth || source.naturalWidth) / 3;
  const scale = (source.videoHeight || source.naturalHeight) / 3172;
  for (const canvas of views) {
    const y = 100 + Number(canvas.dataset.row) * 768;
    canvas.getContext("2d").drawImage(source, column * width, y * scale, width,
      768 * scale, 0, 0, canvas.width, canvas.height);
  }
}
function loadPoster() {
  poster = new Image();
  poster.onload = draw;
  poster.src = tracks.poster;
}
loadPoster();
if (tracks.requestVideoFrameCallback) {
  const frame = () => {
    draw();
    tracks.requestVideoFrameCallback(frame);
  };
  tracks.requestVideoFrameCallback(frame);
} else {
  tracks.addEventListener("timeupdate", draw);
}
tracks.addEventListener("loadeddata", draw);
tracks.addEventListener("seeked", draw);
tracks.addEventListener("play", () => play.textContent = "Pause");
tracks.addEventListener("pause", () => play.textContent = "Play");
function start() {
  tracks.play().catch(() => { play.textContent = "Play"; });
}
play.onclick = () => tracks.paused ? start() : tracks.pause();
if (!reduced.matches) start();

all("[data-set], [data-scene]").forEach(button => {
  button.onclick = () => {
    const next = button.dataset.set || button.dataset.scene;
    if (next === dataset) return;
    dataset = next;
    select("set", next);
    select("scene", next);
    const runTracks = !tracks.paused;
    const runMotion = !motion.paused;
    for (const [player, kind] of [[tracks, "2d"], [motion, "3d"]]) {
      const path = "assets/" + dataset + "_" + kind;
      player.poster = path + ".jpg";
      player.src = path + ".mp4";
    }
    loadPoster();
    if (runTracks) start();
    if (runMotion) motion.play().catch(() => {});
  };
});
all("[data-model]").forEach(button => {
  button.onclick = () => {
    select("model", button.dataset.model);
    column = ["mvtap", "geomvt", "gt"].indexOf(button.dataset.model);
    draw();
  };
});

const metrics = {
  aj2: {
    caption: "2D Average Jaccard · Higher is better",
    rows: [["CoTracker3",41.5,39.9,40.0,36.6],["MV-TAP",44.2,40.3,45.7,36.9],
      ["MV-TAP (4K)",45.9,43.9,50.9,38.5],["GeoMVT (4K)",51.4,50.9,59.5,44.7],
      ["GeoMVT",55.1,54.1,66.4,46.9]],
    finding: "GeoMVT improves 2D AJ on all four benchmarks, including when both models train on the same 4,000 synthetic sequences (4K)."
  },
  aj3: {
    caption: "3D Average Jaccard · Higher is better",
    rows: [["MV-TAP",72.6,80.1,30.7,52.0],["MVTracker",73.3,91.4,68.9,60.8],["GeoMVT",80.6,90.4,56.6,68.1]],
    finding: "Without depth input, GeoMVT surpasses MVTracker on DexYCB and Harmony4D. MVTracker leads on Panoptic Studio and MV-Kubric."
  },
  mte: {
    caption: "3D Median Trajectory Error (cm) · Lower is better",
    rows: [["MV-TAP",1.7,5.4,11.8,19.7],["MVTracker",1.7,3.2,1.3,11.9],["GeoMVT",1.1,3.0,2.5,7.8]],
    finding: "GeoMVT reduces 3D error relative to MV-TAP on all four benchmarks using the same triangulation procedure."
  }
};
function showMetric(key) {
  select("metric", key);
  const {caption, rows, finding} = metrics[key];
  $("caption").textContent = caption;
  $("#finding").textContent = finding;
  const body = $("tbody");
  body.replaceChildren();
  const best = key === "mte" ? Math.min : Math.max;
  for (const row of rows) {
    const tr = body.insertRow();
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = row[0];
    tr.append(label);
    row.slice(1).forEach((value, index) => {
      const cell = tr.insertCell();
      cell.textContent = value.toFixed(1);
      if (value === best(...rows.map(r => r[index+1]))) cell.style.fontWeight = "700";
    });
  }
}
showMetric("aj2");
all("[data-metric]").forEach(button => button.onclick = () => showMetric(button.dataset.metric));

const dialog = $("dialog");
$(".zoom").onclick = () => {
  const img = $(".zoom img");
  $("dialog img").src = img.src;
  $("dialog img").alt = img.alt;
  dialog.showModal();
};
$("#close").onclick = () => dialog.close();
dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
$("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("code").textContent);
    $("#copy").textContent = "Copied";
  } catch {
    const range = document.createRange();
    range.selectNodeContents($("code"));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    $("#copy").textContent = "Text selected";
  }
  setTimeout(() => $("#copy").textContent = "Copy BibTeX", 2000);
};
