/* HDH project page — lazy video, real-robot comparison, charts */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const SPEED = 2;

  /* ---------------- data (paper, Tables I–III) ---------------- */
  const SIM = [
    { n: "Baseline", avg: 78.8, p50: 681, p95: 760, k: "base" },
    { n: "Random", avg: 77.5, p50: 692, p95: 776, k: "base" },
    { n: "GPT-5", avg: 78.3, p50: 27674, p95: 46911, k: "vlm" },
    { n: "GPT-6", avg: 80.7, p50: 7403, p95: 10270, k: "vlm" },
    { n: "HDM", avg: 80.3, p50: 716, p95: 799, k: "ours" },
    { n: "HDH", avg: 82.3, p50: 718, p95: 796, k: "ours" },
  ];
  const V = "static/videos/real/";
  const REAL = {
    plate: {
      name: "Plushie onto plate", hdh: 47, base: 32,
      desc: "<b>Plushie onto plate.</b> The baseline often closes the gripper too early; HDH keeps approaching.",
      hdhEps: [["success 1", "hdh_plate_success_1", 1], ["success 2", "hdh_plate_success_2", 1], ["failure", "hdh_plate_fail", 0]],
      baseEps: [["failure", "base_plate_fail", 0], ["success", "base_plate_success", 1]],
    },
    drawer: {
      name: "Cube out of drawer; close drawer", hdh: 26, base: 19,
      desc: "<b>Cube out of drawer.</b> Take the cube out, then close the drawer.",
      hdhEps: [["success 1", "hdh_drawer_success_1", 1], ["success 2", "hdh_drawer_success_2", 1], ["failure", "hdh_drawer_fail", 0]],
      baseEps: [["failure", "base_drawer_fail", 0], ["success", "base_drawer_success", 1]],
    },
    closet: {
      name: "Strawberry into closet; close door", hdh: 28, base: 16,
      desc: "<b>Strawberry into closet.</b> Put the strawberry in, then close the door.",
      hdhEps: [["success 1", "hdh_closet_success_1", 1], ["success 2", "hdh_closet_success_2", 1], ["failure 1", "hdh_closet_fail_1", 0], ["failure 2", "hdh_closet_fail_2", 0]],
      baseEps: [["failure", "base_closet_fail", 0], ["success", "base_closet_success", 1]],
    },
  };

  const mmss = (seconds) => {
    const time = Math.max(0, Math.floor(seconds));
    return String(Math.floor(time / 60)).padStart(2, "0") + ":" + String(time % 60).padStart(2, "0");
  };

  /* Featured episodes */
  const screen = $("#heroVideo");
  const clips = JSON.parse($("#heroPlaylist").textContent);
  const clipList = $("#heroList");
  const clock = $("#heroClock");
  const clipButtons = clips.map((clip, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = clip.short;
    button.addEventListener("click", () => selectClip(index, true));
    clipList.appendChild(button);
    return button;
  });

  function selectClip(index, play = false) {
    const clip = clips[index];
    if (screen.getAttribute("src") !== clip.src) {
      screen.poster = clip.poster;
      screen.src = clip.src;
      clock.textContent = "00:00";
    }
    $("#heroLabel").textContent = clip.name;
    $("#heroIdx").textContent = String(index + 1).padStart(2, "0") + " / " + String(clips.length).padStart(2, "0");
    screen.setAttribute("aria-label", "HDH demonstration: " + clip.name);
    clipButtons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    if (play) screen.play().catch(() => {});
  }
  screen.addEventListener("timeupdate", () => { clock.textContent = mmss(screen.currentTime * SPEED); });
  selectClip(0);

  /* Real-robot comparisons */
  const panesEl = $("#realPanes");
  const panel = (isHDH, episodes, task) => `
    <div class="vcol">
      <div class="vhead">
        <div><h3>${isHDH ? "HDH" : "Baseline"}</h3><p>π0.5-DROID · K = ${isHDH ? "2" : "1"}</p></div>
        <span class="episode-result"></span>
      </div>
      <video aria-label="${isHDH ? "HDH" : "Baseline"}: ${task}" controls muted playsinline preload="none"></video>
      <div class="episode-controls">
        <span class="clock"><span class="t">00:00</span> real time</span>
        <div class="eps" role="group" aria-label="${isHDH ? "HDH" : "Baseline"} episodes">
          ${episodes.map(([label, file, success]) => `<button type="button" data-file="${file}" data-ok="${success}">${label}</button>`).join("")}
        </div>
      </div>
    </div>`;
  const trialRow = (name, count, winner = false) => `
    <div class="lrow${winner ? " win" : ""}">
      <span class="who">${name} · ${count}/50</span>
      <span class="trial-track" aria-hidden="true"><i style="--success:${count * 2}%"></i></span>
      <span class="pct">${count * 2}%</span>
    </div>`;
  panesEl.innerHTML = Object.entries(REAL).map(([key, task], index) => `
    <div id="pane-${key}" data-pane="${key}" role="tabpanel" aria-labelledby="tab-${key}"${index ? " hidden" : ""}>
      <div class="ladder">${trialRow("HDH", task.hdh, true)}${trialRow("Baseline", task.base)}</div>
      <div class="versus">${panel(true, task.hdhEps, task.name)}${panel(false, task.baseEps, task.name)}</div>
      <p class="vdesc">${task.desc}</p>
    </div>`).join("");

  $$(".vcol", panesEl).forEach((column) => {
    const video = $("video", column);
    const time = $(".clock .t", column);
    const outcome = $(".episode-result", column);
    const buttons = $$(".eps button", column);
    const loadEpisode = (button, play = false) => {
      buttons.forEach((candidate) => candidate.setAttribute("aria-pressed", String(candidate === button)));
      const success = button.dataset.ok === "1";
      outcome.textContent = success ? "Success" : "Failure";
      outcome.classList.toggle("failure", !success);
      const file = V + button.dataset.file;
      video.dataset.src = file + ".mp4";
      video.poster = file + ".jpg";
      time.textContent = "00:00";
      if (play) {
        video.src = video.dataset.src;
        video.play().catch(() => {});
      }
    };
    buttons.forEach((button) => button.addEventListener("click", () => loadEpisode(button, true)));
    video.addEventListener("timeupdate", () => { time.textContent = mmss(video.currentTime * SPEED); });
    loadEpisode(buttons[0]);
  });

  const tabs = $$(".tab[data-task]");
  const panes = $$("[data-pane]", panesEl);
  function selectTask(selected) {
    tabs.forEach((tab) => {
      const active = tab === selected;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panes.forEach((pane) => {
      pane.hidden = pane.dataset.pane !== selected.dataset.task;
      if (pane.hidden) $$("video", pane).forEach((video) => video.pause());
    });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTask(tab));
    tab.addEventListener("keydown", (event) => {
      const destinations = { ArrowLeft: index + tabs.length - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 };
      if (!(event.key in destinations)) return;
      event.preventDefault();
      const target = tabs[destinations[event.key] % tabs.length];
      selectTask(target);
      target.focus();
    });
  });

  /* Load a clip when its player approaches the viewport. */
  const videoObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ target: video, isIntersecting }) => {
      if (isIntersecting && !video.getAttribute("src")) video.src = video.dataset.src;
      if (!isIntersecting) video.pause();
    });
  }, { rootMargin: "180px 0px" });
  $$("video[data-src]").forEach((video) => videoObserver.observe(video));
  videoObserver.observe(screen);

  /* ---------------- tooltip ---------------- */
  const tip = document.createElement("div"); tip.className = "tip"; document.body.appendChild(tip);
  const showTip = (html, x, y) => { tip.innerHTML = html; tip.classList.add("show"); const w = tip.offsetWidth, h = tip.offsetHeight; let L = x + 14, T = y - h - 10; if (L + w > innerWidth - 8) L = x - w - 14; if (T < 8) T = y + 16; tip.style.left = L + "px"; tip.style.top = T + "px"; };
  const hideTip = () => tip.classList.remove("show");

  /* ---------------- accuracy vs latency ---------------- */
  const svg = $("#tradeoff");
  function drawTradeoff() {
    if (!svg) return;
    const narrow = (svg.parentElement.getBoundingClientRect().width || 600) < 460;
    const W = narrow ? 380 : 600, H = narrow ? 300 : 340, m = { l: 44, r: 18, t: 18, b: 44 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const lx0 = Math.log10(400), lx1 = Math.log10(60000), y0 = 76, y1 = 83.5;
    const X = ms => m.l + (Math.log10(ms) - lx0) / (lx1 - lx0) * iw, Y = p => m.t + (1 - (p - y0) / (y1 - y0)) * ih;
    const NS = "http://www.w3.org/2000/svg";
    const el = (tag, a = {}) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); svg.appendChild(n); return n; };
    svg.innerHTML = ""; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    for (let p = 77; p <= 83; p += 2) { el("line", { x1: m.l, x2: m.l + iw, y1: Y(p), y2: Y(p), class: "grid" }); el("text", { x: m.l - 8, y: Y(p) + 4, "text-anchor": "end" }).textContent = p; }
    [500, 1000, 3000, 10000, 30000].forEach(ms => { el("line", { x1: X(ms), x2: X(ms), y1: m.t, y2: m.t + ih, class: "grid" }); el("text", { x: X(ms), y: H - m.b + 18, "text-anchor": "middle" }).textContent = ms >= 1000 ? ms / 1000 + "s" : ms + "ms"; });
    el("line", { x1: m.l, x2: m.l + iw, y1: m.t + ih, y2: m.t + ih, class: "axis" });
    el("text", { x: m.l + iw / 2, y: H - 6, "text-anchor": "middle", class: "lab" }).textContent = "median time per query →";
    el("text", { x: 12, y: m.t + ih / 2, "text-anchor": "middle", class: "lab", transform: `rotate(-90 12 ${m.t + ih / 2})` }).textContent = "avg success (%)";
    el("line", { x1: m.l, x2: m.l + iw, y1: Y(78.8), y2: Y(78.8), class: "base" });
    const ours = SIM[5];
    el("circle", { cx: X(ours.p50), cy: Y(ours.avg), r: 18, class: "halo" });
    const place = { Baseline: [10, 16, "start"], Random: [10, 14, "start"], "GPT-5": [0, 20, "middle"], "GPT-6": [0, -14, "middle"], HDM: [10, 16, "start"], HDH: [12, -10, "start"] };
    SIM.forEach(s => {
      const c = el("circle", { cx: X(s.p50), cy: Y(s.avg), r: s.n === "HDH" ? 7.5 : 6, class: "pt " + s.k });
      const [dx, dy, anchor] = place[s.n];
      el("text", { x: X(s.p50) + dx, y: Y(s.avg) + dy, "text-anchor": anchor, class: "lab" + (s.n === "HDH" ? " ours" : "") }).textContent = s.n === "HDH" ? "HDH (ours)" : s.n;
      const over = ((s.p50 / 681 - 1) * 100);
      const description = `${s.n}, ${s.avg.toFixed(1)}% average success, ${s.p50.toLocaleString()} ms median latency`;
      const detail = `<div class="k">${s.n.toUpperCase()}</div><div class="v">${s.avg.toFixed(1)}% avg success</div><div class="k">p50 ${s.p50.toLocaleString()} ms · p95 ${s.p95.toLocaleString()} ms${s.n === "Baseline" ? "" : ` · ${over >= 0 ? "+" : ""}${over.toFixed(1)}%`}</div>`;
      c.setAttribute("tabindex", "0");
      c.setAttribute("aria-label", description);
      c.addEventListener("mousemove", ev => showTip(detail, ev.clientX, ev.clientY));
      c.addEventListener("mouseleave", hideTip);
      c.addEventListener("focus", () => {
        const rect = c.getBoundingClientRect();
        showTip(detail, rect.x + rect.width / 2, rect.y);
      });
      c.addEventListener("blur", hideTip);
    });
  }
  if (svg) {
    drawTradeoff();
    let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(drawTradeoff, 150); });
  }

  /* Average success */
  const bars = $("#bars");
  if (bars) {
    const lo = 70, hi = 85;
    bars.innerHTML = SIM.map((entry) => {
      const isHDH = entry.n === "HDH";
      const width = ((entry.avg - lo) / (hi - lo) * 100).toFixed(1);
      return `<div class="brow ${entry.k}${isHDH ? " best" : ""}"><span class="n">${isHDH ? "HDH (ours)" : entry.n}</span><span class="track" aria-hidden="true"><i style="width:${width}%"></i></span><span class="v">${entry.avg.toFixed(1)}</span></div>`;
    }).join("");
  }

  /* Navigation */
  const navToggle = $("#navToggle"), navList = $("#navLinks");
  if (navToggle && navList) {
    navToggle.addEventListener("click", () => { const open = navList.classList.toggle("is-open"); navToggle.setAttribute("aria-expanded", open ? "true" : "false"); });
    $$("a", navList).forEach(a => a.addEventListener("click", () => { navList.classList.remove("is-open"); navToggle.setAttribute("aria-expanded", "false"); }));
  }

  /* Figure viewer */
  const viewer = $("#figureViewer");
  const enlarged = $("img", viewer);
  $$(".figure").forEach((button) => button.addEventListener("click", () => {
    const image = $("img", button);
    enlarged.src = image.currentSrc || image.src;
    enlarged.alt = image.alt;
    viewer.showModal();
  }));
  $(".close-figure", viewer).addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (event) => { if (event.target === viewer) viewer.close(); });

  /* BibTeX */
  const copy = $("#copyBib");
  const citation = $("#bibText");
  let copyTimer;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(citation.textContent.trim());
      copy.textContent = "Copied";
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(citation);
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent = "Text selected";
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copy.textContent = "Copy BibTeX"; }, 1800);
  });
})();
