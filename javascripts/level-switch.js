// Version (v3 / v2) and level (beginner / expert) switch of the start page.
// The choice is stored per browser and applied on every page as attributes on <html>.
// Without JavaScript nothing is set, so all content stays visible.
(function () {
  const KEYS = { version: "freedi-wiki-version", level: "freedi-wiki-level", model: "freedi-wiki-model" };
  const ALLOWED = { version: ["v3", "v2"], level: ["beginner", "expert"],
    model: ["all", "x-max3", "x-plus3", "x-smart3", "q1pro", "plus4"] };
  // How a model is written in the tab labels of the pages.
  const MODEL_LABEL = { "x-max3": "X-Max3", "x-plus3": "X-Plus3", "x-smart3": "X-Smart3",
    q1pro: "Q1 Pro", plus4: "Plus4" };

  function read(name) {
    try {
      const value = window.localStorage.getItem(KEYS[name]);
      if (ALLOWED[name].includes(value)) return value;
    } catch (e) { /* storage blocked: use the default */ }
    return ALLOWED[name][0];
  }

  const state = { version: read("version"), level: read("level"), model: read("model") };

  function apply() {
    const root = document.documentElement;
    root.setAttribute("data-fd-version", state.version);
    root.setAttribute("data-fd-level", state.level);
    root.setAttribute("data-fd-model", state.model);
    document.querySelectorAll("[data-fd-model-select]").forEach((box) => { box.value = state.model; });
    selectModelTabs();
    document.querySelectorAll("[data-fd-set]").forEach((button) => {
      const [name, value] = button.getAttribute("data-fd-set").split(":");
      button.setAttribute("aria-pressed", String(state[name] === value));
    });
    syncNav();
    syncToc();
    buildGuideMenu();
    addVersionBanner();
    addGuide();
  }

  // ---- Tabs per printer: open the one of the chosen model ----------------------------------------
  function selectModelTabs() {
    const label = MODEL_LABEL[state.model];
    if (!label) return;
    document.querySelectorAll(".tabbed-set .tabbed-labels label").forEach((tab) => {
      if (tab.textContent.includes(label)) tab.click();
    });
  }

  // ---- Menu: only what fits the chosen version and level ----------------------------------------
  // One menu for everything. Pages that exist for one version only are listed here. Every other page
  // is valid for both versions and stays visible (for example calibration, slicer, restore stock).
  const V2_ONLY_HREFS = [
    "/pages/installation/beforeyoustart/requirements/",
    "/pages/installation/easy-install/preparation/", "/pages/installation/easy-install/freedi-install/",
    "/pages/installation/easy-install/wizard/",
    "/pages/installation/advanced-install/adv-preparation/", "/pages/installation/advanced-install/os-firmware/",
    "/pages/installation/advanced-install/config-require/", "/pages/installation/advanced-install/freedi-adv-install/",
    "/pages/installation/advanced-install/flash-emmc-usb/",
    "/pages/addons-updates/stay-uptodate/freedi-update/", "/pages/addons-updates/stay-uptodate/klipper-update/",
    "/pages/first-steps/system-checks/wi-fi/", "/pages/first-steps/system-checks/exp-filesystem/",
    "/pages/help-community/bugs/", "/pages/home/video-guides/",
  ];
  const V3_ONLY_HREFS = ["/pages/v3/", "/pages/home/model-status/"];
  // What a v3 beginner sees in the menu: the guide, its help pages and the community. Everything else
  // goes deeper and is for experts (the guide links to it where it helps).
  const BEGINNER_HREFS = [
    "/pages/v3/", "/pages/v3/requirements/", "/pages/v3/coming-from-v2/", "/pages/v3/install-image/", "/pages/v3/first-start/", "/pages/v3/setup-without-display/",
    "/pages/v3/caliassist/", "/pages/v3/printing/", "/pages/v3/slicer/", "/pages/v3/updates/", "/pages/v3/macro-updater/",
    "/pages/v3/maintenance/", "/pages/v3/backup/", "/pages/v3/products/",
    "/pages/v3/qidi-box/", "/pages/v3/rescue/", "/pages/v3/report-a-problem/",
    "/pages/v3/mainboard-toolhead-firmware/",
    "/pages/installation/easy-install/q1-toolhead/", "/pages/installation/easy-install/plus4-toolhead/",
    "/pages/home/feat-overview/", "/pages/home/model-status/", "/pages/home/display-function/",
    "/pages/help-community/faq/", // the display's QR code leads here
    "/pages/help-community/discord-github/", "/pages/help-community/support/",
    "/pages/help-community/feature-request/", "/pages/help-community/credits/",
    "/pages/help-community/license/",
  ];
  // Under /pages/v3/, but read by v2 users: visible with both versions.
  const BOTH = "/pages/v3/coming-from-v2/";
  const guideMode = () => state.version === "v3" && state.level === "beginner";
  const normPath = (p) => p.replace(/index\.html$/, "").replace(/\/?$/, "/");
  const matches = (list, path) => list.some((h) => (h === "/pages/v3/" && /\/pages\/v3\/$/.test(path))
    || (h !== "/pages/v3/" && path.endsWith(h)));
  // The start page itself and every page outside /pages/ counts as home.
  const isHome = (path) => !path.includes("/pages/");
  const isBeginnerPage = (path) => isHome(path) || matches(BEGINNER_HREFS, path);

  function itemInfo(item) {
    const own = item.querySelector(":scope > .md-nav__link, :scope > label.md-nav__link, :scope > .md-tabs__link");
    const link = item.querySelector(":scope > a");
    return { title: own ? own.textContent.trim() : "", href: link ? normPath(link.pathname) : "" };
  }

  function leafHidden(href) {
    if (state.version === "v3" && matches(V2_ONLY_HREFS, href)) return true;
    if (state.version === "v2" && !href.endsWith(BOTH)
      && (href.includes("/pages/v3/") || matches(V3_ONLY_HREFS, href))) return true;
    if (guideMode() && !isBeginnerPage(href)) return true;
    return false;
  }

  function syncNav() {
    // Only the menu and the tabs: the table of contents uses the same item class and has its own rule.
    const items = Array.from(document.querySelectorAll(".md-nav--primary .md-nav__item, .md-tabs__item"));
    items.forEach((item) => {
      const info = itemInfo(item);
      const isTab = item.classList.contains("md-tabs__item");
      item.dataset.fdHide = !isTab && info.href && leafHidden(info.href) ? "1" : "";
    });
    // A section whose pages are all hidden disappears as well (deepest first).
    items.reverse().forEach((item) => {
      const sub = item.querySelectorAll(":scope > nav .md-nav__item");
      if (sub.length && !item.dataset.fdHide) {
        const anyVisible = Array.from(sub).some((c) => !c.dataset.fdHide && !c.querySelector(":scope > nav"));
        if (!anyVisible) item.dataset.fdHide = "1";
      }
    });
    items.forEach((item) => { item.style.display = item.dataset.fdHide ? "none" : ""; });
    // The beginner guide is short: open every section so all steps are visible at once.
    if (guideMode()) {
      document.querySelectorAll(".md-nav__item--nested > input.md-nav__toggle").forEach((box) => { box.checked = true; });
    }
    // The top tabs mirror the sidebar sections by title.
    const hiddenTitles = new Set(items.filter((i) => i.dataset.fdHide && i.closest(".md-nav--primary")
      && !i.parentElement.closest(".md-nav__item")).map((i) => itemInfo(i).title));
    document.querySelectorAll(".md-tabs__item").forEach((tab) => {
      const t = itemInfo(tab).title;
      tab.style.display = hiddenTitles.has(t) ? "none" : "";
    });
  }

  // ---- Banner on pages of the other version -------------------------------------------------------
  function addVersionBanner() {
    const article = document.querySelector("article");
    if (!article) return;
    article.querySelectorAll(".fd-banner").forEach((b) => b.remove());
    const path = normPath(location.pathname);
    let msg = "";
    let target = "";
    if (state.version === "v3" && matches(V2_ONLY_HREFS, path)) {
      msg = "This page is for FreeDi v2. You have selected v3.";
      target = "version:v2";
    } else if (state.version === "v2" && !path.endsWith(BOTH) && (path.includes("/pages/v3/") || matches(V3_ONLY_HREFS, path))) {
      msg = "This page is for FreeDi v3. You have selected v2.";
      target = "version:v3";
    }
    if (!msg) return;
    const box = document.createElement("div");
    box.className = "fd-banner";
    box.textContent = msg + " ";
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("data-fd-set", target);
    b.textContent = target === "version:v2" ? "Show v2" : "Show v3";
    box.appendChild(b);
    const title = article.querySelector("h1");
    if (title) title.after(box); else article.prepend(box);
  }

  // ---- Guided path for beginners: previous / next at the bottom -----------------------------------
  // The one guided path for v3 beginners. The start page is step 1, so there is only one welcome page.
  // Paths are relative to the site root.
  const PATH = [
    ["", "Welcome to FreeDi v3"],
    ["pages/home/feat-overview/", "What FreeDi v3 can do"],
    ["pages/v3/requirements/", "What you need"],
    ["pages/v3/install-image/", "Install the image"],
    ["pages/v3/first-start/", "First start and wizard"],
    ["pages/v3/caliassist/", "Calibrate with CaliAssist"],
    ["pages/v3/slicer/", "Set up your slicer"],
    ["pages/v3/updates/", "Keep it up to date"],
    ["pages/v3/macro-updater/", "Macro updater"],
  ];
  // Help pages a beginner may need at any time. They are listed under the steps, not numbered.
  const HELP = [
    ["pages/v3/rescue/", "Something does not work"],
    ["pages/v3/report-a-problem/", "Report a problem"],
    ["pages/v3/qidi-box/", "QIDI Box"],
    ["pages/v3/maintenance/", "Maintenance and lubrication"],
    ["pages/v3/products/", "Recommended products"],
  ];

  // Site root, taken from the logo link (works on localhost and on the published wiki).
  function siteRoot() {
    const logo = document.querySelector("a.md-logo");
    const url = new URL(logo ? logo.getAttribute("href") : "/", location.href);
    return normPath(url.pathname);
  }
  function relPath() {
    const root = siteRoot();
    const here = normPath(location.pathname);
    return here.startsWith(root) ? here.slice(root.length) : here.replace(/^\//, "");
  }

  // Beginners get one fixed, flat menu: the numbered steps and the help pages. No tabs, no sections.
  function buildGuideMenu() {
    document.querySelectorAll(".fd-steps").forEach((n) => n.remove());
    if (!guideMode()) return;
    const root = siteRoot();
    const here = relPath();
    const nav = document.querySelector(".md-nav--primary");
    if (!nav) return;
    const box = document.createElement("div");
    box.className = "fd-steps";
    const head = document.createElement("p");
    head.className = "fd-steps__head";
    head.textContent = "Step by step";
    box.appendChild(head);
    const list = (items, numbered) => {
      const ol = document.createElement(numbered ? "ol" : "ul");
      items.forEach(([href, title]) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = root + href;
        a.textContent = title;
        if (href === here) { a.setAttribute("aria-current", "page"); li.className = "fd-steps__here"; }
        li.appendChild(a);
        if (href === "pages/v3/install-image/") { // a side step, not one of the numbered ones
          const side = document.createElement("a");
          side.href = root + "pages/v3/coming-from-v2/";
          side.textContent = "Coming from v2?";
          if (here === "pages/v3/coming-from-v2/") side.setAttribute("aria-current", "page");
          li.append(document.createElement("br"), side);
        }
        ol.appendChild(li);
      });
      return ol;
    };
    box.appendChild(list(PATH, true));
    const help = document.createElement("p");
    help.className = "fd-steps__head";
    help.textContent = "Help";
    box.appendChild(help);
    box.appendChild(list(HELP, false));
    nav.appendChild(box);
  }
  function addGuide() {
    document.querySelectorAll(".fd-guide").forEach((g) => g.remove());
    document.documentElement.removeAttribute("data-fd-guided");
    if (!guideMode()) return;
    const root = siteRoot();
    const here = relPath();
    // The old second welcome page is not part of the guide any more: beginners go to the start page.
    if (here === "pages/v3/") { location.replace(root); return; }
    const idx = PATH.findIndex(([p]) => p === here);
    const article = document.querySelector("article");
    if (!article) return;
    if (idx < 0) {
      // A page outside the guide: one way back to the last step. Pages outside the beginner menu go
      // deeper than the guide, which the beginner is told first.
      let last = "";
      try { last = window.sessionStorage.getItem("freedi-guide-last") || ""; } catch (e) { /* none */ }
      const back = document.createElement("a");
      back.className = "fd-guide__return";
      back.href = root + last;
      back.textContent = "\u2190 Back to the step-by-step guide";
      const wrap = document.createElement("nav");
      wrap.className = "fd-guide fd-guide--top";
      if (!isBeginnerPage("/" + here) && !HELP.some(([p]) => p === here)) {
        const note = document.createElement("span");
        note.className = "fd-guide__expert";
        note.textContent = "Expert page: it goes deeper than the guide. ";
        wrap.appendChild(note);
      }
      wrap.appendChild(back);
      const t = article.querySelector("h1");
      if (t) t.before(wrap); else article.prepend(wrap);
      return;
    }
    try { window.sessionStorage.setItem("freedi-guide-last", here); } catch (e) { /* ignore */ }
    const bar = document.createElement("nav");
    bar.className = "fd-guide";
    bar.setAttribute("aria-label", "Step by step");
    const prev = PATH[idx - 1];
    const next = PATH[idx + 1];
    const mk = (cls, step, label) => {
      const a = document.createElement("a");
      a.className = cls;
      a.href = root + step[0];
      const small = document.createElement("small");
      small.textContent = label;
      const strong = document.createElement("span");
      strong.textContent = step[1];
      a.append(small, strong);
      return a;
    };
    const count = document.createElement("span");
    count.className = "fd-guide__count";
    count.textContent = "Step " + (idx + 1) + " of " + PATH.length;
    bar.appendChild(prev ? mk("fd-guide__prev", prev, "\u2190 Back") : document.createElement("span"));
    bar.appendChild(count);
    bar.appendChild(next ? mk("fd-guide__next", next, "Next \u2192") : document.createElement("span"));
    article.appendChild(bar);
    document.documentElement.setAttribute("data-fd-guided", "1");
  }

  // The table of contents must not list headings that are hidden right now.
  function syncToc() {
    document.querySelectorAll('.md-nav--secondary a[href*="#"]').forEach((link) => {
      const id = decodeURIComponent(link.hash.slice(1));
      const target = id && document.getElementById(id);
      const item = link.closest("li");
      if (!target || !item) return;
      // Decided from the classes, not from the layout: at DOMContentLoaded the style sheets may not
      // be applied yet, so offsetParent would still say "visible".
      const v3 = state.version === "v3";
      const sel = [v3 ? ".v2-only" : ".v3-only"];
      if (v3 && state.level === "beginner") sel.push(".expert-only");
      if (!v3 || state.level === "expert") sel.push(".beginner-only");
      const hidden = Boolean(target.closest(sel.join(", ")));
      item.style.display = hidden ? "none" : "";
    });
  }

  function set(name, value) {
    state[name] = value;
    try { window.localStorage.setItem(KEYS[name], value); } catch (e) { /* keep for this page only */ }
    apply();
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-fd-set]");
    if (!button) return;
    const [name, value] = button.getAttribute("data-fd-set").split(":");
    set(name, value);
  });
  document.addEventListener("change", (event) => {
    const box = event.target.closest("[data-fd-model-select]");
    if (box && ALLOWED.model.includes(box.value)) set("model", box.value);
  });

  apply();
  // No "expert details are hidden" hint any more: it was one more button on every beginner page and
  // the switch at the top already does the same (Phil 2026-12-22: no doubled buttons for beginners).
  document.addEventListener("DOMContentLoaded", apply);
  // The page may change without a reload (instant navigation).
  if (window.document$ && window.document$.subscribe) window.document$.subscribe(apply);
})();
