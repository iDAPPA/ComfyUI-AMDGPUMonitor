import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

const STORE = "amdgpu-monitor";
const HISTORY = 60;

const CSS = `
.amdmon {
  position: fixed; top: 112px; right: 12px; z-index: 900;
  width: 290px; max-height: calc(100vh - 140px);
  display: flex; flex-direction: column;
  font: 11px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace;
  color: #e6e8ec;
  background: rgba(22, 24, 29, 0.94);
  border: 1px solid #343842; border-radius: 10px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(6px);
  user-select: none;
}
.amdmon-head {
  display: flex; align-items: center; gap: 6px;
  padding: 7px 8px 7px 10px;
  border-bottom: 1px solid #2c3039;
  cursor: grab;
}
.amdmon-head.drag { cursor: grabbing; }
.amdmon-dot { width: 7px; height: 7px; border-radius: 50%; background: #ed1c24; flex: none; }
.amdmon-name { font-weight: 600; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.amdmon-gfx { color: #767d8a; font-size: 10px; flex: none; }
.amdmon-head button {
  flex: none; width: 18px; height: 18px; padding: 0;
  background: none; border: none; border-radius: 4px;
  color: #767d8a; font-size: 13px; line-height: 1; cursor: pointer;
}
.amdmon-head button:hover { background: #2f343e; color: #e6e8ec; }
.amdmon-body { overflow-y: auto; overscroll-behavior: contain; padding: 2px 0 4px; }
.amdmon.collapsed .amdmon-body { display: none; }

.amdmon-sec { padding: 7px 10px 8px; }
.amdmon-sec + .amdmon-sec { border-top: 1px solid #262a32; }
.amdmon-sec h4 {
  margin: 0 0 6px; font-size: 9px; font-weight: 600;
  letter-spacing: 0.09em; text-transform: uppercase; color: #6b7280;
}

.amdmon-tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.amdmon-tile { text-align: center; background: #20242c; border-radius: 6px; padding: 5px 2px 4px; }
.amdmon-tile b { display: block; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
.amdmon-tile span { display: block; margin-top: 1px; font-size: 9px; color: #6b7280; }

.amdmon-spark { display: block; width: 100%; height: 30px; margin-top: 7px; }

.amdmon-row { margin-top: 7px; }
.amdmon-row:first-of-type { margin-top: 0; }
.amdmon-row-top { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 3px; }
.amdmon-row-top i { font-style: normal; color: #9aa1ad; }
.amdmon-row-top em { font-style: normal; color: #cfd3da; font-variant-numeric: tabular-nums; }
.amdmon-track { height: 6px; border-radius: 3px; background: #2b303a; overflow: hidden; }
.amdmon-fill { height: 100%; width: 0; border-radius: 3px; transition: width 0.35s ease-out, background-color 0.3s; }

.amdmon-note { margin-top: 7px; color: #6b7280; font-size: 9px; line-height: 1.4; }

.amdmon-cores { display: flex; gap: 2px; align-items: flex-end; height: 18px; margin-top: 7px; }
.amdmon-core { flex: 1; min-width: 1px; background: #3f4653; border-radius: 1px; transition: height 0.35s ease-out, background-color 0.3s; }

.amdmon-model { display: flex; align-items: baseline; gap: 6px; padding: 3px 0; }
.amdmon-model + .amdmon-model { border-top: 1px dotted #2b303a; }
.amdmon-model i { font-style: normal; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.amdmon-model em { font-style: normal; color: #9aa1ad; font-variant-numeric: tabular-nums; flex: none; }
.amdmon-tag { flex: none; font-size: 8px; padding: 1px 4px; border-radius: 3px; background: #2f343e; color: #8b93a1; }
.amdmon-tag.on { background: #1c3a2a; color: #4ade80; }
.amdmon-tag.off { background: #3a2f1c; color: #fbbf24; }
.amdmon-empty { color: #6b7280; font-style: italic; }

.amdmon-show {
  position: fixed; top: 112px; right: 12px; z-index: 900;
  padding: 5px 10px; font: 11px ui-monospace, monospace;
  color: #e6e8ec; background: rgba(22, 24, 29, 0.94);
  border: 1px solid #343842; border-radius: 8px; cursor: pointer;
}
.amdmon-show:hover { border-color: #4a5160; }
`;

const GiB = 1024 ** 3;
const MiB = 1024 ** 2;

const bytes = (n) => (n >= GiB ? `${(n / GiB).toFixed(1)} GiB` : `${Math.round(n / MiB)} MiB`);
const pct = (used, total) => (total > 0 ? (used / total) * 100 : 0);

// Blue until it matters, amber when it is getting tight, red when it is a problem.
const heat = (value, warn, crit) => (value >= crit ? "#f0564a" : value >= warn ? "#f0a93b" : "#4a9eff");

const el = (tag, cls, parent) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (parent) parent.appendChild(node);
  return node;
};

/** A labelled progress bar: "VRAM   485 MiB / 512 MiB  95%". */
const makeRow = (parent, label) => {
  const row = el("div", "amdmon-row", parent);
  const top = el("div", "amdmon-row-top", row);
  const name = el("i", null, top);
  name.textContent = label;
  const value = el("em", null, top);
  const fill = el("div", "amdmon-fill", el("div", "amdmon-track", row));
  return {
    row,
    setLabel: (text) => (name.textContent = text),
    set(text, percent, warn = 75, crit = 90) {
      value.textContent = text;
      fill.style.width = `${Math.min(100, Math.max(0, percent))}%`;
      fill.style.backgroundColor = heat(percent, warn, crit);
    },
  };
};

const makeTile = (parent, label) => {
  const tile = el("div", "amdmon-tile", parent);
  const value = el("b", null, tile);
  const name = el("span", null, tile);
  name.textContent = label;
  return (text, color) => {
    value.textContent = text;
    value.style.color = color || "#e6e8ec";
  };
};

/** Rolling line chart of the last HISTORY samples, drawn as an inline SVG path. */
const makeSpark = (parent) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "amdmon-spark");
  svg.setAttribute("viewBox", `0 0 ${HISTORY} 104`);
  svg.setAttribute("preserveAspectRatio", "none");
  const area = document.createElementNS("http://www.w3.org/2000/svg", "path");
  area.setAttribute("fill", "rgba(74, 158, 255, 0.13)");
  const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
  line.setAttribute("fill", "none");
  line.setAttribute("stroke", "#4a9eff");
  line.setAttribute("stroke-width", "1.5");
  line.setAttribute("vector-effect", "non-scaling-stroke");
  svg.append(area, line);
  parent.appendChild(svg);

  const samples = [];
  return (value) => {
    samples.push(value);
    if (samples.length > HISTORY) samples.shift();
    const offset = HISTORY - samples.length;
    const points = samples.map((v, i) => `${offset + i},${102 - Math.min(100, Math.max(0, v))}`);
    line.setAttribute("d", `M${points.join("L")}`);
    area.setAttribute("d", `M${offset},104L${points.join("L")}L${HISTORY - 1},104Z`);
  };
};

const makePanel = () => {
  const panel = el("div", "amdmon");
  panel.id = "amdgpu-monitor-panel";

  const head = el("div", "amdmon-head", panel);
  el("div", "amdmon-dot", head);
  const name = el("div", "amdmon-name", head);
  name.textContent = "AMD GPU Monitor";
  const gfx = el("div", "amdmon-gfx", head);
  const collapse = el("button", null, head);
  const close = el("button", null, head);
  collapse.textContent = "–";
  collapse.title = "Collapse";
  close.textContent = "×";
  close.title = "Hide";

  const body = el("div", "amdmon-body", panel);

  const gpuSec = el("div", "amdmon-sec", body);
  el("h4", null, gpuSec).textContent = "GPU";
  const tiles = el("div", "amdmon-tiles", gpuSec);
  const tileBusy = makeTile(tiles, "load");
  const tileTemp = makeTile(tiles, "temp");
  const tilePower = makeTile(tiles, "power");
  const tileClock = makeTile(tiles, "sclk");
  const spark = makeSpark(gpuSec);

  const memSec = el("div", "amdmon-sec", body);
  el("h4", null, memSec).textContent = "GPU memory";
  const vram = makeRow(memSec, "VRAM");
  const gtt = makeRow(memSec, "GTT");
  const memNote = el("div", "amdmon-note", memSec);

  const torchSec = el("div", "amdmon-sec", body);
  el("h4", null, torchSec).textContent = "Torch allocator";
  const torchRow = makeRow(torchSec, "in use");
  const torchNote = el("div", "amdmon-note", torchSec);

  const hostSec = el("div", "amdmon-sec", body);
  el("h4", null, hostSec).textContent = "Host";
  const cpu = makeRow(hostSec, "CPU");
  const cores = el("div", "amdmon-cores", hostSec);
  const ram = makeRow(hostSec, "RAM");
  const swap = makeRow(hostSec, "Swap");
  const hostNote = el("div", "amdmon-note", hostSec);

  const modelSec = el("div", "amdmon-sec", body);
  const modelHead = el("h4", null, modelSec);
  modelHead.textContent = "Loaded models";
  const models = el("div", null, modelSec);

  const show = el("button", "amdmon-show");
  show.textContent = "GPU";
  show.title = "Show AMD GPU Monitor";
  show.style.display = "none";

  const state = JSON.parse(localStorage.getItem(STORE) || "{}");
  const save = () => localStorage.setItem(STORE, JSON.stringify(state));

  if (state.left !== undefined) {
    panel.style.left = `${state.left}px`;
    panel.style.top = `${state.top}px`;
    panel.style.right = "auto";
  }
  if (state.collapsed) {
    panel.classList.add("collapsed");
    collapse.textContent = "+";
  }
  if (state.hidden) {
    panel.style.display = "none";
    show.style.display = "block";
  }

  collapse.addEventListener("click", () => {
    state.collapsed = panel.classList.toggle("collapsed");
    collapse.textContent = state.collapsed ? "+" : "–";
    save();
  });

  close.addEventListener("click", () => {
    panel.style.display = "none";
    show.style.display = "block";
    state.hidden = true;
    save();
  });

  show.addEventListener("click", () => {
    panel.style.display = "flex";
    show.style.display = "none";
    state.hidden = false;
    save();
  });

  // Drag by the header, clamped so the panel can never be parked off-screen.
  head.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.tagName === "BUTTON") return;
    const box = panel.getBoundingClientRect();
    const dx = e.clientX - box.left;
    const dy = e.clientY - box.top;
    head.classList.add("drag");
    head.setPointerCapture(e.pointerId);

    const move = (ev) => {
      state.left = Math.max(0, Math.min(ev.clientX - dx, window.innerWidth - box.width));
      state.top = Math.max(0, Math.min(ev.clientY - dy, window.innerHeight - 40));
      panel.style.left = `${state.left}px`;
      panel.style.top = `${state.top}px`;
      panel.style.right = "auto";
    };
    const up = () => {
      head.classList.remove("drag");
      head.removeEventListener("pointermove", move);
      head.removeEventListener("pointerup", up);
      save();
    };
    head.addEventListener("pointermove", move);
    head.addEventListener("pointerup", up);
  });

  return {
    panel, show, name, gfx, spark, cores,
    tileBusy, tileTemp, tilePower, tileClock,
    vram, gtt, memNote,
    torchRow, torchNote,
    cpu, ram, swap, hostNote,
    modelHead, models,
  };
};

const renderGpu = (ui, gpu) => {
  ui.name.textContent = gpu.name;
  ui.name.title = gpu.name;
  ui.gfx.textContent = gpu.gfx || "";

  const busy = gpu.busy ?? 0;
  ui.tileBusy(`${busy}%`, heat(busy, 101, 101));
  ui.spark(busy);

  // Hotspot runs hottest where it exists, so report the worst sensor.
  const temps = Object.values(gpu.temps);
  const temp = temps.length ? Math.max(...temps) : null;
  ui.tileTemp(temp === null ? "—" : `${Math.round(temp)}°`, temp === null ? null : heat(temp, 80, 95));

  ui.tilePower(gpu.power === null ? "—" : `${Math.round(gpu.power)}W`);

  const sclk = gpu.clocks.sclk;
  ui.tileClock(sclk === undefined ? "—" : `${(sclk / 1000).toFixed(1)}G`);

  const vramPct = pct(gpu.vram_used, gpu.vram_total);
  const gttPct = pct(gpu.gtt_used, gpu.gtt_total);

  // On an APU the VRAM window is a fixed stub that always reads near-full; GTT
  // is where models actually live. Both bars are always present either way, so
  // the layout never shifts between refreshes.
  if (gpu.unified) {
    ui.vram.setLabel("VRAM window");
    ui.gtt.setLabel("GTT (unified)");
    ui.vram.set(`${bytes(gpu.vram_used)} / ${bytes(gpu.vram_total)}`, vramPct, 101, 101);
    ui.gtt.set(`${bytes(gpu.gtt_used)} / ${bytes(gpu.gtt_total)}`, gttPct);
    ui.memNote.textContent =
      "Unified memory: the GTT pool is system RAM mapped for the GPU and is the number that matters. " +
      "The VRAM window is a small fixed carve-out and sits near full by design.";
  } else {
    ui.vram.setLabel("VRAM");
    ui.gtt.setLabel("GTT (host)");
    ui.vram.set(`${bytes(gpu.vram_used)} / ${bytes(gpu.vram_total)}`, vramPct);
    ui.gtt.set(`${bytes(gpu.gtt_used)} / ${bytes(gpu.gtt_total)}`, gttPct, 60, 85);
    ui.memNote.textContent = "GTT is system RAM mapped for the GPU; it filling up means models are spilling off the card.";
  }
};

const renderTorch = (ui, torch) => {
  const activePct = pct(torch.active, torch.total);
  ui.torchRow.setLabel(`in use · ${torch.device}`);
  ui.torchRow.set(`${bytes(torch.active)} / ${bytes(torch.total)}`, activePct);
  ui.torchNote.textContent =
    `${bytes(torch.reserved)} reserved · ${bytes(torch.cached)} cached and reusable · ${bytes(torch.free)} free`;
};

const renderHost = (ui, host) => {
  const label = host.cpu_temp === null ? "CPU" : `CPU · ${Math.round(host.cpu_temp)}°`;
  ui.cpu.setLabel(host.cpu_clock ? `${label} · ${(host.cpu_clock / 1000).toFixed(1)} GHz` : label);
  ui.cpu.set(`${host.cpu_percent.toFixed(0)}%`, host.cpu_percent, 101, 101);

  // One bar per thread, so a single-threaded stall is visible at a glance.
  while (ui.cores.children.length < host.cpu_per_core.length) el("div", "amdmon-core", ui.cores);
  host.cpu_per_core.forEach((value, i) => {
    const bar = ui.cores.children[i];
    bar.style.height = `${Math.max(6, value)}%`;
    bar.style.backgroundColor = heat(value, 70, 90);
  });

  ui.ram.set(`${bytes(host.ram_used)} / ${bytes(host.ram_total)}`, pct(host.ram_used, host.ram_total));
  ui.swap.set(`${bytes(host.swap_used)} / ${bytes(host.swap_total)}`, pct(host.swap_used, host.swap_total), 10, 40);
  ui.hostNote.textContent = `${host.cpu_cores} cores / ${host.cpu_threads} threads · ComfyUI RSS ${bytes(host.process_rss)}`;
};

const renderModels = (ui, models) => {
  ui.modelHead.textContent = models.length ? `Loaded models (${models.length})` : "Loaded models";
  ui.models.replaceChildren();

  if (!models.length) {
    const empty = el("div", "amdmon-empty", ui.models);
    empty.textContent = "nothing loaded";
    return;
  }

  for (const model of models) {
    const row = el("div", "amdmon-model", ui.models);
    const label = el("i", null, row);
    label.textContent = model.name;
    label.title = `${model.name} on ${model.device}`;

    if (model.offloaded > 0) {
      const tag = el("span", "amdmon-tag off", row);
      tag.textContent = `${Math.round((model.offloaded / model.size) * 100)}% off`;
      tag.title = `${bytes(model.offloaded)} offloaded to host memory`;
    } else if (model.active) {
      const tag = el("span", "amdmon-tag on", row);
      tag.textContent = "resident";
    } else {
      const tag = el("span", "amdmon-tag", row);
      tag.textContent = "idle";
    }

    el("em", null, row).textContent = bytes(model.size);
  }
};

const render = (ui, data) => {
  if (!data.gpus || !data.gpus.length) return;
  renderGpu(ui, data.gpus[0]);
  renderTorch(ui, data.torch);
  renderHost(ui, data.host);
  renderModels(ui, data.models);
};

app.registerExtension({
  name: "amdgpu.monitor",
  async setup() {
    // A stale copy of this extension installed under another folder name would
    // otherwise stack a second panel in the same corner.
    if (document.getElementById("amdgpu-monitor-panel")) return;

    const style = el("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    const ui = makePanel();
    document.body.append(ui.panel, ui.show);

    api.addEventListener("amdgpu_monitor.stats", (e) => render(ui, e.detail));

    // Fill in immediately rather than showing zeroes until the first tick.
    try {
      const res = await api.fetchApi("/amdgpu_monitor/stats");
      if (res.ok) render(ui, await res.json());
    } catch (err) {
      console.warn("[AMD GPU Monitor] initial fetch failed", err);
    }
  },
});
