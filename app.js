/* ==========================================================
   HealthWise AI — app.js
   Progressive-enhancement layer for the static landing page.
   No build step, no dependencies — vanilla DOM + IntersectionObserver.
   ========================================================== */

const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

document.addEventListener("DOMContentLoaded", () => {
  initNavScrollState();
  initMobileNav();
  initScrollSpy();
  initSmoothAnchorScroll();
  initScrollReveal();
  initChatDemoLoop();
  initStaticControlsToast();
});

/* ---------------------------------------------------------
   1. Sticky nav gains a stronger shadow once the page scrolls
   --------------------------------------------------------- */
function initNavScrollState() {
  const nav = document.querySelector(".nav");
  if (!nav) return;

  const setState = () => {
    const scrolled = window.scrollY > 12;
    nav.style.boxShadow = scrolled
      ? "0 8px 24px -18px rgba(15, 46, 42, 0.45)"
      : "none";
    nav.style.background = scrolled
      ? "rgba(246, 248, 246, 0.96)"
      : "rgba(246, 248, 246, 0.86)";
  };

  setState();
  window.addEventListener("scroll", setState, { passive: true });
}

/* ---------------------------------------------------------
   2. Mobile nav toggle
   The stylesheet hides .nav-links below 980px with no way to
   open them — this injects a hamburger button and a dropdown
   panel, purely in JS/inline styles.
   --------------------------------------------------------- */
function initMobileNav() {
  const navInner = document.querySelector(".nav-inner");
  const navLinks = document.querySelector(".nav-links");
  const navCta = document.querySelector(".nav-cta");
  if (!navInner || !navLinks) return;

  const mq = window.matchMedia("(max-width: 980px)");

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.id = "navToggle";
  toggle.setAttribute("aria-label", "Toggle menu");
  toggle.setAttribute("aria-expanded", "false");
  Object.assign(toggle.style, {
    display: "none",
    background: "transparent",
    border: "1.5px solid var(--ink)",
    borderRadius: "8px",
    width: "38px",
    height: "34px",
    cursor: "pointer",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    gap: "4px",
  });
  toggle.innerHTML = `
    <span class="nav-toggle-bar" style="display:block;width:18px;height:2px;background:var(--ink);transition:transform .2s ease, opacity .2s ease;"></span>
    <span class="nav-toggle-bar" style="display:block;width:18px;height:2px;background:var(--ink);transition:transform .2s ease, opacity .2s ease;"></span>
    <span class="nav-toggle-bar" style="display:block;width:18px;height:2px;background:var(--ink);transition:transform .2s ease, opacity .2s ease;"></span>
  `;
  navInner.insertBefore(toggle, navCta || null);

  const bars = toggle.querySelectorAll(".nav-toggle-bar");
  let open = false;

  const closeMenu = () => {
    open = false;
    toggle.setAttribute("aria-expanded", "false");
    navLinks.style.display = mq.matches ? "none" : "";
    navLinks.style.position = "";
    navLinks.style.top = "";
    navLinks.style.left = "";
    navLinks.style.right = "";
    navLinks.style.flexDirection = "";
    navLinks.style.padding = "";
    navLinks.style.background = "";
    navLinks.style.borderBottom = "";
    navLinks.style.gap = "";
    navLinks.style.boxShadow = "";
    bars[0].style.transform = "";
    bars[1].style.opacity = "1";
    bars[2].style.transform = "";
  };

  const openMenu = () => {
    open = true;
    toggle.setAttribute("aria-expanded", "true");
    Object.assign(navLinks.style, {
      display: "flex",
      position: "absolute",
      top: "100%",
      left: "0",
      right: "0",
      flexDirection: "column",
      padding: "1rem 2rem 1.4rem",
      background: "rgba(246, 248, 246, 0.98)",
      borderBottom: "1px solid var(--line)",
      gap: "1rem",
      boxShadow: "0 12px 24px -18px rgba(15, 46, 42, 0.45)",
    });
    bars[0].style.transform = "translateY(6px) rotate(45deg)";
    bars[1].style.opacity = "0";
    bars[2].style.transform = "translateY(-6px) rotate(-45deg)";
  };

  toggle.addEventListener("click", () => (open ? closeMenu() : openMenu()));
  navLinks.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => mq.matches && closeMenu())
  );

  const syncForBreakpoint = () => {
    toggle.style.display = mq.matches ? "flex" : "none";
    closeMenu();
  };

  mq.addEventListener("change", syncForBreakpoint);
  syncForBreakpoint();
}

/* ---------------------------------------------------------
   3. Scroll-spy: highlight the nav link for the section in view
   --------------------------------------------------------- */
function initScrollSpy() {
  const links = Array.from(document.querySelectorAll(".nav-links a"));
  if (!links.length) return;

  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if (!sections.length) return;

  links.forEach((link) => (link.style.transition = "opacity .15s ease, color .15s ease"));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const link = links.find(
          (l) => l.getAttribute("href") === `#${entry.target.id}`
        );
        if (!link) return;
        if (entry.isIntersecting) {
          links.forEach((l) => {
            l.style.opacity = "0.75";
            l.style.color = "var(--ink)";
          });
          link.style.opacity = "1";
          link.style.color = "var(--coral-deep)";
        }
      });
    },
    { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
  );

  sections.forEach((s) => observer.observe(s));
}

/* ---------------------------------------------------------
   4. Smooth anchor scroll that accounts for the sticky header
   --------------------------------------------------------- */
function initSmoothAnchorScroll() {
  const nav = document.querySelector(".nav");
  const anchors = document.querySelectorAll('a[href^="#"]');

  anchors.forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const id = anchor.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;

      e.preventDefault();
      const navHeight = nav ? nav.getBoundingClientRect().height : 0;
      const top =
        target.getBoundingClientRect().top + window.scrollY - navHeight - 16;

      window.scrollTo({
        top,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
      history.pushState(null, "", id);
    });
  });
}

/* ---------------------------------------------------------
   5. Scroll reveal for feature cards & stack nodes
   --------------------------------------------------------- */
function initScrollReveal() {
  const targets = document.querySelectorAll(".feature-card, .stack-node");
  if (!targets.length) return;

  if (prefersReducedMotion) return;

  targets.forEach((el, i) => {
    el.style.opacity = "0";
    el.style.transform = "translateY(18px)";
    el.style.transition = `opacity .55s ease ${(i % 3) * 0.08}s, transform .55s ease ${
      (i % 3) * 0.08
    }s`;
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = "1";
          entry.target.style.transform = "translateY(0)";
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  targets.forEach((el) => observer.observe(el));
}

/* ---------------------------------------------------------
   6. Hero chat mockup — looping "live" demo
   Cycles through canned exchanges so the signature chat
   window feels alive rather than static.
   --------------------------------------------------------- */
function initChatDemoLoop() {
  const chatBody = document.querySelector(".chat-body");
  const typingEl = document.querySelector(".chat-typing");
  if (!chatBody || !typingEl || prefersReducedMotion) return;

  const queue = [
    {
      user: "What about the ibuprofen strip from last week?",
      bot: "<strong>Ibuprofen 400mg</strong> — an NSAID for pain and inflammation. Take with food; expiry read as 11/2026.",
      chip: { title: "OCR result attached", sub: "Composition · Dosage · Expiry: 11/2026" },
    },
    {
      user: "Any interactions with the amoxicillin?",
      bot: "No major interaction on file between the two. Still worth flagging to your doctor if you're taking both together.",
    },
    {
      user: "Can you save this to my ABHA record?",
      bot: "Synced. Both entries are now attached to your linked ABHA health account for your next visit.",
    },
    {
      user: "Export today's conversation as a PDF.",
      bot: "Done — your PDF is ready in the download tab below the chat window.",
    },
  ];

  let i = 0;
  let cancelled = false;

  const wait = (ms) =>
    new Promise((resolve) => {
      const t = setTimeout(resolve, ms);
      if (cancelled) clearTimeout(t);
    });

  const buildUserMsg = (text) => {
    const div = document.createElement("div");
    div.className = "msg msg-user";
    div.style.opacity = "0";
    div.style.transition = "opacity .35s ease";
    div.innerHTML = `<p>${text}</p>`;
    return div;
  };

  const buildBotMsg = (item) => {
    const div = document.createElement("div");
    div.className = "msg msg-bot";
    div.style.opacity = "0";
    div.style.transition = "opacity .35s ease";
    const chip = item.chip
      ? `<div class="ocr-chip">
           <span class="ocr-chip-icon">⌗</span>
           <div>
             <p class="ocr-chip-title">${item.chip.title}</p>
             <p class="ocr-chip-sub">${item.chip.sub}</p>
           </div>
         </div>`
      : "";
    div.innerHTML = `
      <span class="msg-avatar">HW</span>
      <div class="msg-bubble">
        <p>${item.bot}</p>
        ${chip}
      </div>`;
    return div;
  };

  const fadeIn = (el) => requestAnimationFrame(() => (el.style.opacity = "1"));

  const pruneOldMessages = () => {
    const messages = chatBody.querySelectorAll(".msg");
    const excess = messages.length - 4;
    for (let n = 0; n < excess; n++) {
      messages[n].remove();
    }
  };

  async function runCycle() {
    while (!cancelled) {
      const item = queue[i % queue.length];
      i += 1;

      // Ask the next question
      await wait(3200);
      if (cancelled) return;
      const userMsg = buildUserMsg(item.user);
      chatBody.insertBefore(userMsg, typingEl);
      fadeIn(userMsg);
      pruneOldMessages();

      // "Typing…" beat
      await wait(1800);
      if (cancelled) return;

      // Reveal the answer
      const botMsg = buildBotMsg(item);
      chatBody.insertBefore(botMsg, typingEl);
      fadeIn(botMsg);
      pruneOldMessages();
    }
  }

  // Pause the loop while the tab isn't visible to save cycles
  document.addEventListener("visibilitychange", () => {
    cancelled = document.hidden;
    if (!document.hidden) runCycle();
  });

  runCycle();
}

/* ---------------------------------------------------------
   7. Friendly toasts for the non-functional demo controls
   (the PDF tab and the chat input are part of the mockup,
   not wired to real data on this static page).
   --------------------------------------------------------- */
function initStaticControlsToast() {
  let toastEl = null;
  let hideTimer = null;

  const showToast = (message) => {
    if (!toastEl) {
      toastEl = document.createElement("div");
      Object.assign(toastEl.style, {
        position: "fixed",
        left: "50%",
        bottom: "28px",
        transform: "translate(-50%, 12px)",
        background: "var(--ink)",
        color: "var(--paper)",
        fontFamily: "var(--body)",
        fontSize: "0.86rem",
        padding: "0.75rem 1.15rem",
        borderRadius: "999px",
        boxShadow: "0 18px 34px -18px rgba(15,46,42,0.55)",
        opacity: "0",
        transition: "opacity .25s ease, transform .25s ease",
        zIndex: "60",
        pointerEvents: "none",
        maxWidth: "88vw",
        textAlign: "center",
      });
      document.body.appendChild(toastEl);
    }

    toastEl.textContent = message;
    requestAnimationFrame(() => {
      toastEl.style.opacity = "1";
      toastEl.style.transform = "translate(-50%, 0)";
    });

    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      toastEl.style.opacity = "0";
      toastEl.style.transform = "translate(-50%, 12px)";
    }, 2600);
  };

  const pdfTab = document.querySelector(".pdf-tab");
  if (pdfTab) {
    pdfTab.style.cursor = "pointer";
    pdfTab.addEventListener("click", () =>
      showToast("Demo preview — PDF export isn't wired up yet in this frontend-only build.")
    );
  }

  const inputBar = document.querySelector(".chat-inputbar");
  if (inputBar) {
    inputBar.style.cursor = "pointer";
    inputBar.addEventListener("click", () =>
      showToast("This is a static preview of the assistant — no live chat backend yet.")
    );
  }
}
