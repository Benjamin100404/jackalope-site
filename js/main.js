const ARTWORKS = {
  hunger: {
    eyebrow: "[DESTAQUE PRINCIPAL · 01]",
    title: "Hunger",
    src: "./assets/gallery/art-01-hunger.jpg",
    width: 1200,
    height: 1056,
    ratioText: "1.14 : 1 (Paisagem)"
  },
  sweetDream: {
    eyebrow: "[ACERVO · 02]",
    title: "Sweet Dream · Anakt",
    src: "./assets/gallery/art-02-sweet-dream.jpg",
    width: 1200,
    height: 960,
    ratioText: "5 : 4 (Paisagem)"
  },
  chomp: {
    eyebrow: "[ACERVO · 03]",
    title: "Chomp!",
    src: "./assets/gallery/art-03-chomp.jpg",
    width: 638,
    height: 680,
    ratioText: "0.94 : 1 (Retrato Curto)"
  },
  pomegranate: {
    eyebrow: "[ACERVO · 04]",
    title: "Romã & Morangos",
    src: "./assets/gallery/art-04-pomegranate.jpg",
    width: 604,
    height: 680,
    ratioText: "0.89 : 1 (Retrato)"
  },
  seraph: {
    eyebrow: "[FILOSOFIA · 05]",
    title: "Seraph & Rosary",
    src: "./assets/gallery/art-05-seraph.jpg",
    width: 547,
    height: 680,
    ratioText: "0.80 : 1 (Retrato)"
  },
  winter: {
    eyebrow: "[ACERVO · 06]",
    title: "Dança na Neve",
    src: "./assets/gallery/art-06-winter.jpg",
    width: 544,
    height: 680,
    ratioText: "4 : 5 (Retrato)"
  },
  chalice: {
    eyebrow: "[ELEMENTO INTERATIVO · 07]",
    title: "Two Sons, One Hunger",
    src: "./assets/gallery/art-07-chalice.jpg",
    width: 429,
    height: 680,
    ratioText: "0.63 : 1 (Retrato Vertical)"
  }
};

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
    { threshold: 0.1 }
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
      const speed = parseFloat(el.dataset.speed || "0.04");
      const shift = Math.max(-36, Math.min(36, centerOffset * speed * -0.45));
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

function initLightbox() {
  const modal = document.getElementById("lightbox-modal");
  const backdrop = document.getElementById("lb-backdrop");
  const closeBtn = document.getElementById("lb-close");
  const frame = document.getElementById("lb-frame");
  const img = document.getElementById("lb-img");
  const eyebrow = document.getElementById("lb-eyebrow");
  const title = document.getElementById("lb-title");
  const specs = document.getElementById("lb-specs");

  const openArtwork = (key) => {
    const art = ARTWORKS[key];
    if (!art) return;

    frame.style.setProperty("--native-w", `${art.width}px`);
    frame.style.setProperty("--display-w", `${art.width}px`);
    img.src = art.src;
    img.width = art.width;
    img.height = art.height;
    img.alt = art.title;

    eyebrow.textContent = art.eyebrow;
    title.textContent = art.title;
    specs.textContent = `Resolução original intacta: ${art.width} × ${art.height} px · Proporção ${art.ratioText}`;

    modal.classList.remove("hidden");
  };

  const close = () => modal.classList.add("hidden");

  document.querySelectorAll("[data-art]").forEach((el) => {
    el.addEventListener("click", () => openArtwork(el.dataset.art));
    el.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        openArtwork(el.dataset.art);
      }
    });
  });

  backdrop.addEventListener("click", close);
  closeBtn.addEventListener("click", close);
  return close;
}

function initTicketModal(closeLightbox) {
  const modal = document.getElementById("ticket-modal");
  const backdrop = document.getElementById("ticket-backdrop");
  const closeBtn = document.getElementById("ticket-close");
  const form = document.getElementById("ticket-form");
  const status = document.getElementById("ticket-status");

  const open = () => {
    status.textContent = "";
    modal.classList.remove("hidden");
  };
  const close = () => modal.classList.add("hidden");

  document.getElementById("open-tickets-bottom").addEventListener("click", open);
  document.getElementById("open-contact-footer").addEventListener("click", open);
  backdrop.addEventListener("click", close);
  closeBtn.addEventListener("click", close);

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const visitor = form.visitor.value.trim();
    const session = form.session.value;
    status.textContent = `Reserva registrada para ${visitor} (${session}).`;
    form.reset();
  });

  window.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      closeLightbox();
      close();
    }
  });
}

initReveals();
initScrollParallax();
const closeLightbox = initLightbox();
initTicketModal(closeLightbox);
