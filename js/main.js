import { ForestAudio } from "./audio.js";
import { ForestScene } from "./forestScene.js";
import { TRAIL_WAYPOINTS } from "./waypoints.js";

const els = {
  canvas: document.getElementById("webgl-canvas"),
  loadingOverlay: document.getElementById("loading-overlay"),
  entryScreen: document.getElementById("entry-screen"),
  entryBg: document.querySelector(".entry-layer-bg"),
  entryMid: document.querySelector(".entry-layer-mid"),
  entryFg: document.querySelector(".entry-layer-fg"),
  enterAudioBtn: document.getElementById("enter-with-audio-btn"),
  enterSilentBtn: document.getElementById("enter-silent-btn"),
  hudTop: document.getElementById("hud-top"),
  hudBottom: document.getElementById("hud-bottom"),
  callout: document.getElementById("waypoint-callout"),
  calloutIndex: document.getElementById("callout-index"),
  calloutZone: document.getElementById("callout-zone"),
  calloutTitle: document.getElementById("callout-title"),
  calloutExcerpt: document.getElementById("callout-excerpt"),
  calloutInspectBtn: document.getElementById("callout-inspect-btn"),
  fireflyBoostBtn: document.getElementById("firefly-boost-btn"),
  audioToggleBtn: document.getElementById("audio-toggle-btn"),
  audioIcon: document.getElementById("audio-icon"),
  audioLabel: document.getElementById("audio-label"),
  prevStopBtn: document.getElementById("prev-stop-btn"),
  nextStopBtn: document.getElementById("next-stop-btn"),
  progressFill: document.getElementById("progress-fill"),
  progressStops: document.getElementById("progress-stops"),
  loreModal: document.getElementById("lore-modal"),
  modalBackdrop: document.getElementById("modal-backdrop"),
  modalCloseBtn: document.getElementById("modal-close-btn"),
  modalImage: document.getElementById("modal-image"),
  modalCaption: document.getElementById("modal-caption"),
  modalEyebrow: document.getElementById("modal-eyebrow"),
  modalTitle: document.getElementById("modal-title"),
  modalSubtitle: document.getElementById("modal-subtitle"),
  modalBody: document.getElementById("modal-body"),
  modalQuote: document.getElementById("modal-quote"),
  modalPrevBtn: document.getElementById("modal-prev-btn"),
  modalNextBtn: document.getElementById("modal-next-btn")
};

const state = {
  entered: false,
  progress: 0,
  activeStopIndex: 0,
  modalOpen: false,
  modalIndex: 0,
  fireflyBoost: false,
  dragging: false,
  lastPointer: { x: 0, y: 0 }
};

const audio = new ForestAudio();

const forest = new ForestScene(els.canvas, TRAIL_WAYPOINTS, {
  onReady: () => {
    els.loadingOverlay.classList.add("hidden");
  },
  onWaypointClick: (index) => {
    if (!state.entered) return;
    jumpToStop(index);
    openModal(index);
  }
});

function buildProgressStops() {
  els.progressStops.innerHTML = "";
  TRAIL_WAYPOINTS.forEach((wp, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "progress-stop";
    btn.setAttribute("aria-label", `${wp.title} (${wp.zone})`);
    btn.title = wp.title;
    btn.addEventListener("click", () => jumpToStop(index));
    els.progressStops.appendChild(btn);
  });
}

function findNearestStop(progress) {
  let bestIndex = 0;
  let bestDist = Infinity;
  TRAIL_WAYPOINTS.forEach((wp, idx) => {
    const d = Math.abs(progress - wp.t);
    if (d < bestDist) {
      bestDist = d;
      bestIndex = idx;
    }
  });
  return bestIndex;
}

function updateHud() {
  els.progressFill.style.width = `${(state.progress * 100).toFixed(1)}%`;

  const nearest = findNearestStop(state.progress);
  state.activeStopIndex = nearest;
  const wp = TRAIL_WAYPOINTS[nearest];

  els.calloutIndex.textContent = wp.indexLabel;
  els.calloutZone.textContent = wp.zone;
  els.calloutTitle.textContent = wp.title;
  els.calloutExcerpt.textContent = wp.excerpt;

  const stopBtns = els.progressStops.querySelectorAll(".progress-stop");
  stopBtns.forEach((btn, idx) => {
    btn.classList.toggle("active", idx === nearest);
  });
}

function setTrailProgress(nextProgress) {
  state.progress = Math.min(1, Math.max(0, nextProgress));
  forest.setTargetProgress(state.progress);
  updateHud();
}

function jumpToStop(index) {
  const clamped = (index + TRAIL_WAYPOINTS.length) % TRAIL_WAYPOINTS.length;
  setTrailProgress(TRAIL_WAYPOINTS[clamped].t);
}

function syncAudioUi(isPlaying) {
  els.audioToggleBtn.setAttribute("aria-pressed", String(isPlaying));
  els.audioIcon.classList.toggle("active", isPlaying);
  els.audioLabel.textContent = isPlaying ? "Som: Ligado" : "Som: Desligado";
}

async function enterExperience(withAudio) {
  if (state.entered) return;
  state.entered = true;

  if (withAudio) {
    const ok = await audio.start();
    syncAudioUi(ok);
  } else {
    syncAudioUi(false);
  }

  els.entryScreen.classList.add("hidden");
  els.hudTop.classList.remove("hidden");
  els.hudBottom.classList.remove("hidden");
  els.callout.classList.remove("hidden");
  setTrailProgress(TRAIL_WAYPOINTS[0].t);
}

function renderModal(index) {
  const clamped = (index + TRAIL_WAYPOINTS.length) % TRAIL_WAYPOINTS.length;
  state.modalIndex = clamped;
  const wp = TRAIL_WAYPOINTS[clamped];

  els.modalImage.src = wp.image;
  els.modalImage.alt = wp.title;
  els.modalCaption.textContent = wp.caption;
  els.modalEyebrow.textContent = `MARCO ${wp.indexLabel} · ${wp.zone.toUpperCase()}`;
  els.modalTitle.textContent = wp.title;
  els.modalSubtitle.textContent = wp.subtitle;
  els.modalBody.innerHTML = wp.paragraphs.map((p) => `<p>${p}</p>`).join("");
  els.modalQuote.textContent = wp.quote;
}

function openModal(index) {
  state.modalOpen = true;
  renderModal(index);
  els.loreModal.classList.remove("hidden");
}

function closeModal() {
  state.modalOpen = false;
  els.loreModal.classList.add("hidden");
}

function updateEntryParallax(nx, ny) {
  if (state.entered) return;
  els.entryBg.style.transform = `translate3d(${nx * -8}px, ${ny * -5}px, 0)`;
  els.entryMid.style.transform = `translate3d(${nx * -18}px, ${ny * -10}px, 0)`;
  els.entryFg.style.transform = `translate3d(${nx * -30}px, ${ny * -16}px, 0)`;
}

function bindEvents() {
  els.enterAudioBtn.addEventListener("click", () => enterExperience(true));
  els.enterSilentBtn.addEventListener("click", () => enterExperience(false));

  els.audioToggleBtn.addEventListener("click", async () => {
    const playing = await audio.toggle();
    syncAudioUi(playing);
  });

  els.fireflyBoostBtn.addEventListener("click", () => {
    state.fireflyBoost = !state.fireflyBoost;
    forest.setFireflyBoost(state.fireflyBoost);
    els.fireflyBoostBtn.setAttribute("aria-pressed", String(state.fireflyBoost));
  });

  els.prevStopBtn.addEventListener("click", () => jumpToStop(state.activeStopIndex - 1));
  els.nextStopBtn.addEventListener("click", () => jumpToStop(state.activeStopIndex + 1));
  els.calloutInspectBtn.addEventListener("click", () => openModal(state.activeStopIndex));

  els.modalCloseBtn.addEventListener("click", closeModal);
  els.modalBackdrop.addEventListener("click", closeModal);
  els.modalPrevBtn.addEventListener("click", () => {
    const next = (state.modalIndex - 1 + TRAIL_WAYPOINTS.length) % TRAIL_WAYPOINTS.length;
    jumpToStop(next);
    renderModal(next);
  });
  els.modalNextBtn.addEventListener("click", () => {
    const next = (state.modalIndex + 1) % TRAIL_WAYPOINTS.length;
    jumpToStop(next);
    renderModal(next);
  });

  window.addEventListener(
    "wheel",
    (ev) => {
      if (!state.entered || state.modalOpen) return;
      const delta = ev.deltaY * 0.00045;
      setTrailProgress(state.progress + delta);
    },
    { passive: true }
  );

  window.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && state.modalOpen) {
      closeModal();
      return;
    }
    if (!state.entered || state.modalOpen) return;

    if (ev.key === "ArrowUp" || ev.key === "ArrowRight" || ev.key === "w" || ev.key === "W") {
      setTrailProgress(state.progress + 0.04);
    } else if (ev.key === "ArrowDown" || ev.key === "ArrowLeft" || ev.key === "s" || ev.key === "S") {
      setTrailProgress(state.progress - 0.04);
    }
  });

  window.addEventListener("pointermove", (ev) => {
    const nx = (ev.clientX / window.innerWidth) * 2 - 1;
    const ny = -((ev.clientY / window.innerHeight) * 2 - 1);

    updateEntryParallax(nx, ny);
    if (!state.entered || state.modalOpen) return;

    if (state.dragging) {
      const dy = ev.clientY - state.lastPointer.y;
      setTrailProgress(state.progress - dy * 0.0012);
      state.lastPointer = { x: ev.clientX, y: ev.clientY };
    }
    forest.setLookOffset(nx * 0.65, ny * 0.45);
  });

  els.canvas.addEventListener("pointerdown", (ev) => {
    state.dragging = true;
    state.lastPointer = { x: ev.clientX, y: ev.clientY };
  });

  window.addEventListener("pointerup", () => {
    state.dragging = false;
  });
}

buildProgressStops();
bindEvents();
updateHud();
