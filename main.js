(() => {
  document.documentElement.classList.add("js");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Split display headings into characters for a staggered rise.
  document.querySelectorAll(".split").forEach((el) => {
    const text = el.textContent;
    el.textContent = "";
    [...text].forEach((c, i) => {
      const s = document.createElement("span");
      s.className = "ch";
      s.style.setProperty("--i", i);
      s.textContent = c === " " ? " " : c;
      el.appendChild(s);
    });
  });

  // Reveal on scroll.
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }),
    { threshold: 0.15, rootMargin: "0px 0px -6% 0px" }
  );
  const pending = new Set(document.querySelectorAll("[data-reveal], .split"));
  pending.forEach((el) => io.observe(el));
  // Fallback for browsers/frames where IntersectionObserver is throttled.
  const check = () => {
    pending.forEach((el) => {
      if (el.classList.contains("in")) { pending.delete(el); return; }
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * 0.94 && r.bottom > 0) { el.classList.add("in"); pending.delete(el); }
    });
  };
  check();
  addEventListener("load", check);
  addEventListener("scroll", check, { passive: true });
  addEventListener("resize", check);

  // Videos only play while on screen.
  const vio = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting && !reduce) v.play().catch(() => {});
      else v.pause();
    }),
    { threshold: 0.25 }
  );
  document.querySelectorAll("video[data-autoplay]").forEach((v) => vio.observe(v));

  // Seamless marquees: duplicate each track once.
  document.querySelectorAll(".reel-track, .marquee-track").forEach((t) => {
    [...t.children].forEach((c) => {
      const clone = c.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      t.appendChild(clone);
    });
  });

  // Lightbox: films with sound, or a full-size carousel slide.
  const lb = document.querySelector(".lightbox");
  const lbv = lb.querySelector("video");
  const lbi = document.createElement("img");
  lbi.hidden = true;
  lb.appendChild(lbi);
  const show = () => { lb.hidden = false; requestAnimationFrame(() => lb.classList.add("open")); };
  const open = (name) => {
    lbi.hidden = true; lbv.hidden = false;
    lbv.src = `assets/video/${name}.mp4`;
    show();
    lbv.muted = false;
    lbv.play().catch(() => {});
  };
  const openImg = (src, alt) => {
    lbv.hidden = true; lbi.hidden = false;
    lbi.src = src; lbi.alt = alt || "";
    show();
  };
  const close = () => {
    lb.classList.remove("open");
    lbv.pause();
    setTimeout(() => { lb.hidden = true; lbv.removeAttribute("src"); lbv.load(); lbi.removeAttribute("src"); }, 400);
  };
  document.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => open(b.dataset.open)));
  // The project title row (year, name, arrow) opens the same film.
  document.querySelectorAll(".project").forEach((p) => {
    const media = p.querySelector("[data-open]");
    p.querySelector(".project-title").addEventListener("click", () => open(media.dataset.open));
  });
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target.closest(".lightbox-close")) close(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !lb.hidden) close(); });

  // Aspect-ratio switch (16:9 / 1:1 / 9:16) on multi-format films.
  document.querySelectorAll("[data-ratios]").forEach((card) => {
    const media = card.querySelector(".project-media");
    const v = media.querySelector("video");
    const base = media.dataset.open.replace(/-(16x9|1x1|9x16)$/, "");
    card.querySelectorAll(".ratio-switch button").forEach((b) => b.addEventListener("click", () => {
      const r = b.dataset.r;
      card.querySelectorAll(".ratio-switch button").forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      media.dataset.open = `${base}-${r}`;
      media.dataset.ratio = r;
      media.classList.add("swapping");
      setTimeout(() => {
        v.src = `assets/video/${base}-${r}.mp4`;
        v.play().catch(() => {});
        media.classList.remove("swapping");
      }, 250);
    }));
  });

  // Curved carousel: cards ride a concave arc and drift like the tools strip.
  const curve = document.querySelector(".curve");
  if (curve) {
    const stage = curve.querySelector(".curve-stage");
    const originals = [...stage.children];
    let cards = [...originals];
    let step = 0, total = 0, pos = 0, speed = reduce ? 0 : 38, target = speed;
    const layout = () => {
      const cw = cards[0].offsetWidth;
      step = cw + Math.max(16, cw * 0.1);
      // enough copies that the wrap point is always off-screen
      while (cards.length * step < curve.offsetWidth + step * 4) {
        originals.forEach((c) => {
          const k = c.cloneNode(true); k.setAttribute("aria-hidden", "true"); k.tabIndex = -1;
          stage.appendChild(k); cards.push(k);
        });
      }
      total = cards.length * step;
    };
    const place = () => {
      const half = curve.offsetWidth / 2;
      cards.forEach((c, i) => {
        let x = ((i * step - pos) % total + total) % total;
        x -= total / 2;
        const o = Math.max(-1.6, Math.min(1.6, x / half));
        const z = o * o * 120;
        const rot = -o * 38;
        c.style.transform = `translate(-50%, -50%) translateX(${x}px) translateZ(${z}px) rotateY(${rot}deg)`;
        c.style.opacity = String(Math.max(0, Math.min(1, 1.9 - Math.abs(o))));
        c.style.zIndex = String(100 - Math.round(Math.abs(o) * 50));
      });
    };
    layout(); place();
    addEventListener("resize", () => { layout(); place(); });
    curve.addEventListener("mouseenter", () => { target = 0; });
    curve.addEventListener("mouseleave", () => { target = speed; });
    // drag to scrub
    let dragX = null, moved = 0;
    curve.addEventListener("pointerdown", (e) => { dragX = e.clientX; moved = 0; });
    addEventListener("pointermove", (e) => {
      if (dragX === null) return;
      const dx = e.clientX - dragX; dragX = e.clientX; moved += Math.abs(dx); pos -= dx; place();
    });
    addEventListener("pointerup", () => { dragX = null; });
    stage.addEventListener("click", (e) => {
      const card = e.target.closest(".curve-card");
      if (!card || moved > 6) return;
      const img = card.querySelector("img");
      openImg(`assets/carousel/${card.dataset.img}.jpg`, img.alt);
    });
    let vel = speed, last = performance.now();
    const tick = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      vel += (target - vel) * 0.06;
      if (Math.abs(vel) > 0.01 && dragX === null) { pos += vel * dt; place(); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // Oversized cursor + hero parallax (desktop pointers only).
  if (matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce) {
    document.body.classList.add("has-cursor");
    const cur = document.querySelector(".cursor");
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener("mousemove", (e) => {
      if (!cur.classList.contains("live")) { cx = e.clientX; cy = e.clientY; cur.classList.add("live"); }
      x = e.clientX; y = e.clientY;
    });
    document.addEventListener("mouseleave", () => cur.classList.remove("live"));
    addEventListener("mousedown", () => cur.classList.add("press"));
    addEventListener("mouseup", () => cur.classList.remove("press"));
    document.querySelectorAll("a, button").forEach((el) => {
      el.addEventListener("mouseenter", () => cur.classList.add("hover"));
      el.addEventListener("mouseleave", () => cur.classList.remove("hover"));
    });
    const props = [...document.querySelectorAll(".hero .prop")];
    const tick = () => {
      cx += (x - cx) * 0.22; cy += (y - cy) * 0.22;
      cur.style.transform = `translate(${cx - 3}px, ${cy - 2}px)`;
      const dx = (cx / innerWidth - 0.5), dy = (cy / innerHeight - 0.5);
      props.forEach((p, i) => {
        const d = 14 + i * 8;
        p.style.setProperty("--px", `${dx * d}px`);
        p.style.setProperty("--py", `${dy * d}px`);
      });
      requestAnimationFrame(tick);
    };
    tick();
  }
})();
