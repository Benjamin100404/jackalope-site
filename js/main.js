const TOURS = {
  pines: {
    eyebrow: "[01] PAVILHÃO SUL · ABSTRAÇÃO",
    title: "Pinheiros da Abstração",
    body: "Entre troncos verticais e névoa esmeralda, camadas de cor se desdobram conforme o seu olhar percorre a profundidade da mata."
  },
  oaks: {
    eyebrow: "[02] ALAMEDA CENTRAL · CUBISMO",
    title: "Carvalhos do Cubismo",
    body: "Feixes de sol cortam as copas centenárias formando planos geométricos de luz dourada sobre o musgo antigo."
  },
  palms: {
    eyebrow: "[03] JARDIM FINAL · SURREALISMO",
    title: "Palmeiras do Surrealismo",
    body: "Vaga-lumes flutuam em ritmo lento sobre a clareira, misturando memória botânica, reflexos na água e sonho."
  }
};

class FireflyLayer {
  constructor(canvas, count = 24) {
    this.canvas = canvas;
    if (!this.canvas) return;
    this.ctx = canvas.getContext("2d");
    this.count = count;
    this.particles = [];
    this.resize();
    this.seed();
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, rect.width);
    this.h = Math.max(1, rect.height);
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  seed() {
    this.particles = Array.from({ length: this.count }, () => ({
      x: Math.random() * this.w,
      y: Math.random() * this.h,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.08 - Math.random() * 0.22,
      r: 1.1 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      speed: 0.02 + Math.random() * 0.03
    }));
  }

  draw(time) {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.w, this.h);

    for (const p of this.particles) {
      p.phase += p.speed;
      p.x += p.vx + Math.sin(time * 0.0008 + p.phase) * 0.14;
      p.y += p.vy;

      if (p.y < -10) {
        p.y = this.h + 10;
        p.x = Math.random() * this.w;
      }
      if (p.x < -10) p.x = this.w + 10;
      if (p.x > this.w + 10) p.x = -10;

      const alpha = 0.25 + (Math.sin(p.phase) * 0.5 + 0.5) * 0.65;
      const radius = p.r * 4.2;
      const grad = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
      grad.addColorStop(0, `rgba(255, 244, 198, ${alpha})`);
      grad.addColorStop(0.4, `rgba(244, 198, 92, ${alpha * 0.45})`);
      grad.addColorStop(1, "rgba(244, 198, 92, 0)");

      this.ctx.fillStyle = grad;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }
}

function initReveals() {
  const els = document.querySelectorAll(".reveal");
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  els.forEach((el) => obs.observe(el));
}

function initScrollParallax() {
  const items = Array.from(document.querySelectorAll(".parallax-el"));
  let ticking = false;

  const update = () => {
    const vh = window.innerHeight || 1;
    items.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const centerOffset = rect.top + rect.height / 2 - vh / 2;
      const speed = parseFloat(el.dataset.speed || "0.05");
      const shift = Math.max(-45, Math.min(45, centerOffset * speed * -0.5));
      if (el.classList.contains("butterfly-left")) {
        el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0) rotate(22deg)`;
      } else if (el.classList.contains("butterfly-right")) {
        el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0) rotate(-18deg) scaleX(-1)`;
      } else {
        el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
      }
    });
    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    },
    { passive: true }
  );
  update();
}

function initCanvasParticles() {
  const layers = [
    new FireflyLayer(document.getElementById("hero-fireflies"), 26),
    new FireflyLayer(document.getElementById("philosophy-fireflies"), 24),
    new FireflyLayer(document.getElementById("shards-glint"), 20),
    new FireflyLayer(document.getElementById("tour-fireflies"), 34)
  ];

  window.addEventListener("resize", () => {
    layers.forEach((l) => l.resize());
  });

  const loop = (time) => {
    layers.forEach((l) => l.draw(time));
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  return layers[3];
}

function initInteractiveSecrets() {
  const btn = document.getElementById("reveal-secret-btn");
  const hint = document.getElementById("secret-hint");
  const notes = [
    "Nota do curador #07: Nos dias de neblina alta, os pigmentos dourados da moldura parecem respirar junto ao musgo.",
    "Nota do curador #12: Cada borboleta nas exposições foi desenhada a partir de folhas reais da clareira.",
    "Nota do curador #19: Diz a lenda que o Jackalope só aparece para quem percorre a trilha sem pressa."
  ];
  let idx = 0;

  btn.addEventListener("click", () => {
    hint.textContent = notes[idx % notes.length];
    hint.classList.remove("hidden");
    idx += 1;
  });
}

function initModals(tourFireflies) {
  const tourModal = document.getElementById("tour-modal");
  const tourBackdrop = document.getElementById("tour-backdrop");
  const tourClose = document.getElementById("tour-close");
  const tourStage = document.getElementById("tour-stage");
  const tourLayers = Array.from(tourStage.querySelectorAll(".tour-layer"));
  const tourEyebrow = document.getElementById("tour-eyebrow");
  const tourTitle = document.getElementById("tour-title");
  const tourBody = document.getElementById("tour-body");

  const closeTour = () => tourModal.classList.add("hidden");

  document.querySelectorAll("[data-tour]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const data = TOURS[btn.dataset.tour];
      if (!data) return;
      tourEyebrow.textContent = data.eyebrow;
      tourTitle.textContent = data.title;
      tourBody.textContent = data.body;
      tourModal.classList.remove("hidden");
      requestAnimationFrame(() => tourFireflies.resize());
    });
  });

  tourStage.addEventListener("pointermove", (ev) => {
    const rect = tourStage.getBoundingClientRect();
    const nx = (ev.clientX - rect.left) / rect.width - 0.5;
    const ny = (ev.clientY - rect.top) / rect.height - 0.5;
    tourLayers.forEach((layer) => {
      const d = parseFloat(layer.dataset.tdepth || "0.04");
      layer.style.transform = `translate3d(${(-nx * d * 240).toFixed(1)}px, ${(-ny * d * 180).toFixed(1)}px, 0) scale(1.06)`;
    });
  });

  tourBackdrop.addEventListener("click", closeTour);
  tourClose.addEventListener("click", closeTour);

  // Modal de Ingressos / Contato
  const ticketModal = document.getElementById("ticket-modal");
  const ticketBackdrop = document.getElementById("ticket-backdrop");
  const ticketClose = document.getElementById("ticket-close");
  const ticketForm = document.getElementById("ticket-form");
  const ticketStatus = document.getElementById("ticket-status");

  const openTickets = () => {
    ticketStatus.textContent = "";
    ticketModal.classList.remove("hidden");
  };
  const closeTickets = () => ticketModal.classList.add("hidden");

  document.getElementById("open-tickets-hero").addEventListener("click", openTickets);
  document.getElementById("open-tickets-bottom").addEventListener("click", openTickets);
  document.getElementById("open-contact-footer").addEventListener("click", openTickets);
  ticketBackdrop.addEventListener("click", closeTickets);
  ticketClose.addEventListener("click", closeTickets);

  ticketForm.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const visitor = ticketForm.visitor.value.trim();
    const session = ticketForm.session.value;
    ticketStatus.textContent = `Reserva registrada para ${visitor} (${session}). Nos vemos na clareira!`;
    ticketForm.reset();
  });

  window.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      closeTour();
      closeTickets();
    }
  });
}

initReveals();
initScrollParallax();
const tourFireflies = initCanvasParticles();
initInteractiveSecrets();
initModals(tourFireflies);
