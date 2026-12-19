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
function start(player) {
  player.play().catch(() => {
    if (player === tracks && player.paused) play.textContent = "Play";
  });
}
play.onclick = () => tracks.paused ? start(tracks) : tracks.pause();
if (!reduced.matches) {
  start(tracks);
  start(motion);
}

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
    if (runTracks) start(tracks);
    if (runMotion) start(motion);
  };
});
all("[data-model]").forEach(button => {
  button.onclick = () => {
    select("model", button.dataset.model);
    column = button.dataset.model === "geomvt" ? 1 : 2;
    draw();
  };
});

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
