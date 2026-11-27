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

  // Lightbox player with sound.
  const lb = document.querySelector(".lightbox");
  const lbv = lb.querySelector("video");
  const open = (name) => {
    lbv.src = `assets/video/${name}.mp4`;
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add("open"));
    lbv.muted = false;
    lbv.play().catch(() => {});
  };
  const close = () => {
    lb.classList.remove("open");
    lbv.pause();
    setTimeout(() => { lb.hidden = true; lbv.removeAttribute("src"); lbv.load(); }, 400);
  };
  document.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => open(b.dataset.open)));
  // The project title row (year, name, arrow) opens the same film.
  document.querySelectorAll(".project").forEach((p) => {
    const media = p.querySelector("[data-open]");
    p.querySelector(".project-title").addEventListener("click", () => open(media.dataset.open));
  });
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target.closest(".lightbox-close")) close(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !lb.hidden) close(); });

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
