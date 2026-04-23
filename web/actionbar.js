import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

let compactRef = null;

const makeBar = (color, titleText) => {
    const wrapper = document.createElement('div');
    wrapper.style.display = 'flex';
    wrapper.style.flexDirection = 'column';
    wrapper.style.alignItems = 'flex-start';
    wrapper.style.gap = '1px';

    const title = document.createElement('div');
    title.style.fontSize = '10px';
    title.style.color = '#ccc';
    title.style.fontWeight = '600';
    title.style.marginBottom = '1px';
    title.textContent = titleText;

    const barOuter = document.createElement('div');
    barOuter.style.width = '64px';
    barOuter.style.height = '16px';
    barOuter.style.background = '#222';
    barOuter.style.borderRadius = '6px';
    barOuter.style.position = 'relative';
    barOuter.style.overflow = 'hidden';

    const barInner = document.createElement('div');
    barInner.style.height = '100%';
    barInner.style.width = '0%';
    barInner.style.background = color;
    barInner.style.transition = 'width 0.3s ease';

    const label = document.createElement('div');
    label.style.position = 'absolute';
    label.style.top = '0';
    label.style.left = '4px';
    label.style.height = '100%';
    label.style.lineHeight = '16px';
    label.style.fontSize = '11px';
    label.style.color = '#fff';
    label.style.textShadow = '1px 1px 1px #000';
    label.style.pointerEvents = 'none';
    label.style.whiteSpace = 'nowrap';
    label.textContent = '0%';

    barOuter.appendChild(barInner);
    barOuter.appendChild(label);
    wrapper.appendChild(title);
    wrapper.appendChild(barOuter);

    return { wrapper, barInner, label };
};

const createCompactElement = () => {
    const el = document.createElement('div');
    el.className = 'amd-gpu-compact';
    el.style.display = 'flex';
    el.style.flexDirection = 'column';
    el.style.gap = '2px';
    el.style.alignItems = 'flex-start';
    el.style.padding = '1px 3px';
    el.style.background = 'transparent';

    const cpu = makeBar('#8ad1ff', 'CPU');
    const ram = makeBar('#47a0ff', 'RAM (GB)');
    const gpu = makeBar('#47a0ff', 'GPU');
    const vram = makeBar('#9be56b', 'VRAM (GB)');
    const gtt = makeBar('#ffad33', 'GTT (GB)');
    const tmp = makeBar('#ff4d4d', 'TEMP');

    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.gap = '4px';
    row.style.alignItems = 'center';
    row.appendChild(cpu.wrapper);
    row.appendChild(ram.wrapper);
    row.appendChild(gpu.wrapper);
    row.appendChild(vram.wrapper);
    row.appendChild(gtt.wrapper);
    row.appendChild(tmp.wrapper);

    el.appendChild(row);

    compactRef = {
        el,
        cpuWrapper: cpu.wrapper,
        cpuBar: cpu.barInner,
        cpuLabel: cpu.label,
        ramWrapper: ram.wrapper,
        ramBar: ram.barInner,
        ramLabel: ram.label,
        gpuWrapper: gpu.wrapper,
        gpuBar: gpu.barInner,
        gpuLabel: gpu.label,
        vramWrapper: vram.wrapper,
        vramBar: vram.barInner,
        vramLabel: vram.label,
        gttWrapper: gtt.wrapper,
        gttBar: gtt.barInner,
        gttLabel: gtt.label,
        tmpWrapper: tmp.wrapper,
        tmpBar: tmp.barInner,
        tmpLabel: tmp.label
    };

    return compactRef;
};

const updateCompactUI = (compact, data) => {
    if (!compact || !data) return;
    const now = Date.now();
    if (compact._lastUpdate && (now - compact._lastUpdate) < 250) return;
    compact._lastUpdate = now;
    const gpu = (data.gpus && data.gpus[0]) || {};
    const utilization = Math.max(0, Math.min(100, gpu.gpu_utilization || 0));
    const vramPercent = Math.max(0, Math.min(100, gpu.vram_used_percent || 0));
    const rawTotal = Number(gpu.gtt_total || 0);
    const rawUsed = Number(gpu.gtt_used || 0);
    let gttTotalMB = rawTotal; let gttUsedMB = rawUsed;
    if (rawTotal > 1024 * 1024) gttTotalMB = rawTotal / (1024 * 1024);
    if (rawUsed > 1024 * 1024) gttUsedMB = rawUsed / (1024 * 1024);
    gttTotalMB = Math.round(gttTotalMB); gttUsedMB = Math.round(gttUsedMB);
    let gttPercent = typeof gpu.gtt_used_percent === 'number' ? gpu.gtt_used_percent : (gttTotalMB > 0 ? Math.max(0, Math.min(100, Math.round((gttUsedMB / gttTotalMB) * 100))) : 0);
    const temp = gpu.gpu_temperature || 0;

    compact.gpuBar.style.width = `${utilization}%`;
    compact.gpuLabel.textContent = `${utilization}%`;
    compact.vramBar.style.width = `${vramPercent}%`;

    const rawVramTotal = Number(gpu.vram_total || 0);
    const rawVramUsed = Number(gpu.vram_used || 0);
    let vramTotalMB = rawVramTotal; let vramUsedMB = rawVramUsed;
    if (rawVramTotal > 1024 * 1024) vramTotalMB = rawVramTotal / (1024 * 1024);
    if (rawVramUsed > 1024 * 1024) vramUsedMB = rawVramUsed / (1024 * 1024);
    const vramUsedGB = (vramUsedMB / 1024); const vramTotalGB = (vramTotalMB / 1024);
    compact.vramLabel.textContent = `${vramUsedGB.toFixed(1)} / ${vramTotalGB.toFixed(1)}`;

    compact.gttBar.style.width = `${gttPercent}%`;
    const gttUsedGB = (gttUsedMB / 1024); const gttTotalGB = (gttTotalMB / 1024);
    compact.gttLabel.textContent = `${gttUsedGB.toFixed(1)} / ${gttTotalGB.toFixed(1)}`;

    compact.tmpBar.style.width = `${Math.min(100, temp)}%`;
    compact.tmpLabel.textContent = `${temp}°C`;

    const setColor = (bar, value) => {
        if (value > 85) bar.style.background = '#ff4d4d';
        else if (value > 70) bar.style.background = '#ffad33';
        else bar.style.background = '#47a0ff';
    };

    setColor(compact.gpuBar, utilization);
    setColor(compact.vramBar, vramPercent);
    setColor(compact.gttBar, gttPercent);
    setColor(compact.tmpBar, Math.min(100, temp));

    const cpuUtil = Number(data.cpu_utilization || 0);
    if (compact.cpuBar) {
        compact.cpuBar.style.width = `${Math.max(0, Math.min(100, cpuUtil))}%`;
        compact.cpuLabel.textContent = `${cpuUtil}%`;
        if (cpuUtil > 90) compact.cpuBar.style.background = '#ff4d4d';
        else if (cpuUtil > 60) compact.cpuBar.style.background = '#ffad33';
        else compact.cpuBar.style.background = '#47a0ff';
    }

    const usedMB = Number(data.system_ram_used || 0);
    const totalMB2 = Number(data.system_ram_total || 0);
    const ramPercent = Number(data.system_ram_used_percent || (totalMB2>0?Math.round((usedMB/totalMB2)*100):0));
    if (compact.ramBar) {
        compact.ramBar.style.width = `${Math.max(0, Math.min(100, ramPercent))}%`;
        compact.ramLabel.textContent = `${(usedMB/1024).toFixed(1)} / ${(totalMB2/1024).toFixed(1)}`;
        // Use same color thresholds as other bars
        if (ramPercent > 90) compact.ramBar.style.background = '#ff4d4d';
        else if (ramPercent > 70) compact.ramBar.style.background = '#ffad33';
        else compact.ramBar.style.background = '#47a0ff';
    }
};

const addActionBarButton = () => {
    if (!compactRef) return;
    if (document.querySelector('.amd-gpu-compact')) return;

    const settingsGroupElem = app && app.menu && app.menu.settingsGroup && app.menu.settingsGroup.element ? app.menu.settingsGroup.element : null;
    const queueAnchor = document.getElementById('queue-button') || document.querySelector('.comfyui-queue-button')?.parentElement;
    const toolbar = queueAnchor || document.querySelector('.comfyui-toolbar') || document.querySelector('.toolbar') || null;
    if (!settingsGroupElem && !toolbar) return;

    try {
        if (!compactRef) compactRef = createCompactElement();
        try { compactRef.el.title = 'AMD GPU Monitor'; compactRef.el.setAttribute('aria-label', 'AMD GPU Monitor'); } catch (e) {}
        try {
            compactRef.el.style.cursor = 'pointer';
            compactRef.el.addEventListener('click', () => {
                const monitorElem = document.querySelector('.amd-gpu-monitor');
                if (!monitorElem) return;
                const isHidden = getComputedStyle(monitorElem).display === 'none' || monitorElem.style.display === 'none';
                if (isHidden) {
                    // Show panel and hide compact actionbar
                    monitorElem.style.display = 'block';
                    try { localStorage.removeItem('amd-gpu-monitor-closed'); } catch (e) {}
                    try { compactRef.el.style.display = 'none'; } catch (e) {}
                } else {
                    // Hide panel and show compact actionbar
                    monitorElem.style.display = 'none';
                    try { localStorage.setItem('amd-gpu-monitor-closed', 'true'); } catch (e) {}
                    try { compactRef.el.style.display = ''; } catch (e) {}
                }
            });
        } catch (e) {}

        const node = compactRef.el;
        if (settingsGroupElem && typeof settingsGroupElem.before === 'function') settingsGroupElem.before(node); else if (toolbar) toolbar.appendChild(node);

        try {
            if (!document.querySelector('.amd-gpu-compact-menu-btn')) {
                const menuBtn = document.createElement('button');
                menuBtn.className = 'amd-gpu-compact-menu-btn comfyui-button';
                menuBtn.title = 'AMD Monitor options';
                menuBtn.textContent = '▾';
                menuBtn.style.marginLeft = '0px';

                const menu = document.createElement('div');
                menu.className = 'amd-gpu-compact-menu';
                menu.style.position = 'absolute';
                menu.style.background = '#222';
                menu.style.border = '1px solid #333';
                menu.style.padding = '1px';
                menu.style.borderRadius = '1px';
                menu.style.display = 'none';
                menu.style.zIndex = '10001';
                menu.style.color = '#ddd';
                menu.style.fontSize = '12px';

                const addToggle = (key, labelText, wrapper) => {
                    const item = document.createElement('div');
                    item.style.display = 'flex'; item.style.alignItems = 'center'; item.style.gap = '6px'; item.style.marginBottom = '4px';
                    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = localStorage.getItem(key) !== '0'; cb.addEventListener('change', () => { const show = cb.checked; localStorage.setItem(key, show ? '1' : '0'); try { wrapper.style.display = show ? '' : 'none'; } catch (e) {} });
                    const lbl = document.createElement('div'); lbl.textContent = labelText;
                    item.appendChild(cb); item.appendChild(lbl); menu.appendChild(item);
                    const show = localStorage.getItem(key) !== '0'; try { wrapper.style.display = show ? '' : 'none'; } catch (e) {}
                };

                document.body.appendChild(menu);
                // Order: CPU, RAM, GPU, VRAM, GTT, TEMP
                addToggle('amd-compact-show-cpu', 'CPU', compactRef.cpuWrapper);
                addToggle('amd-compact-show-ram', 'RAM', compactRef.ramWrapper);
                addToggle('amd-compact-show-gpu', 'GPU', compactRef.gpuWrapper);
                addToggle('amd-compact-show-vram', 'VRAM', compactRef.vramWrapper);
                addToggle('amd-compact-show-gtt', 'GTT', compactRef.gttWrapper);
                addToggle('amd-compact-show-temp', 'TEMP', compactRef.tmpWrapper);

                menuBtn.addEventListener('click', (e) => { e.stopPropagation(); if (menu.style.display === 'none') { const rect = menuBtn.getBoundingClientRect(); menu.style.left = `${rect.left}px`; menu.style.top = `${rect.bottom + 6}px`; menu.style.display = ''; } else { menu.style.display = 'none'; } });
                document.addEventListener('click', () => { menu.style.display = 'none'; });
                if (node.parentElement) node.parentElement.insertBefore(menuBtn, node.nextSibling);
            }
        } catch (e) {}
    } catch (e) {}
};

// Register listener for updates
api.addEventListener("amd_gpu_monitor", (event) => {
    try { if (compactRef) updateCompactUI(compactRef, event.detail); } catch (e) {}
});

// Wait and add action bar button
try { if (app && app.ui && app.ui.loaded) app.ui.loaded.then(() => { if (!compactRef) createCompactElement(); setTimeout(addActionBarButton, 300); }); else { if (!compactRef) createCompactElement(); setTimeout(addActionBarButton, 300); } } catch (e) { if (!compactRef) createCompactElement(); setTimeout(addActionBarButton, 300); }

export { createCompactElement, updateCompactUI };
