import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

// Create the detailed monitor UI element and handle updates
const createMonitorElement = () => {
    // Create main container
    const container = document.createElement("div");
    container.className = "amd-gpu-monitor";
    container.style.position = "absolute";
    container.style.top = "40px"; // Moved down to avoid toolbar
    container.style.right = "5px";
    container.style.zIndex = "1000";
    container.style.backgroundColor = "#1a1a1a";
    container.style.color = "#fff";
    container.style.padding = "10px";
    container.style.borderRadius = "5px";
    container.style.fontFamily = "monospace";
    container.style.fontSize = "12px";
    container.style.boxShadow = "0 0 10px rgba(0, 0, 0, 0.5)";
    container.style.width = "220px";
    container.style.userSelect = "none";
    
    // Add title
    const title = document.createElement("div");
    title.style.fontWeight = "bold";
    title.style.marginBottom = "5px";
    title.style.display = "flex";
    title.style.alignItems = "center";
    title.style.justifyContent = "space-between";
    title.innerHTML = '<span style="color: #ff5555;">AMD GPU Monitor</span>';
    
    // Add collapse and close buttons
    const collapseButton = document.createElement("button");
    collapseButton.innerHTML = "−";
    collapseButton.style.background = "none";
    collapseButton.style.border = "none";
    collapseButton.style.color = "#888";
    collapseButton.style.cursor = "pointer";
    collapseButton.style.fontSize = "14px";
    collapseButton.style.padding = "0 5px";
    collapseButton.title = "Collapse/Expand";
    
    const closeButton = document.createElement("button");
    closeButton.innerHTML = "×";
    closeButton.style.background = "none";
    closeButton.style.border = "none";
    closeButton.style.color = "#888";
    closeButton.style.cursor = "pointer";
    closeButton.style.fontSize = "14px";
    closeButton.style.padding = "0 5px";
    closeButton.title = "Close";

    const buttonContainer = document.createElement("div");
    buttonContainer.appendChild(collapseButton);
    buttonContainer.appendChild(closeButton);
    title.appendChild(buttonContainer);
    container.appendChild(title);

    const content = document.createElement("div");
    content.className = "amd-gpu-monitor-content";
    container.appendChild(content);

    // CPU
    const cpuSection = document.createElement("div");
    cpuSection.style.marginBottom = "8px";
    const cpuLabel = document.createElement("div");
    cpuLabel.textContent = "CPU Utilization:";
    cpuLabel.style.marginBottom = "2px";
    const cpuBarContainer = document.createElement("div");
    cpuBarContainer.style.height = "15px";
    cpuBarContainer.style.backgroundColor = "#333";
    cpuBarContainer.style.borderRadius = "3px";
    cpuBarContainer.style.position = "relative";
    const cpuBar = document.createElement("div");
    cpuBar.className = "amd-cpu-bar";
    cpuBar.style.height = "100%";
    cpuBar.style.width = "0%";
    cpuBar.style.backgroundColor = "#47a0ff";
    cpuBar.style.borderRadius = "3px";
    cpuBar.style.transition = "width 0.5s ease-out, background-color 0.3s";
    const cpuText = document.createElement("div");
    cpuText.className = "amd-cpu-text";
    cpuText.textContent = "0%";
    cpuText.style.position = "absolute";
    cpuText.style.top = "0";
    cpuText.style.left = "5px";
    cpuText.style.lineHeight = "15px";
    cpuText.style.textShadow = "1px 1px 1px #000";
    cpuBarContainer.appendChild(cpuBar);
    cpuBarContainer.appendChild(cpuText);
    cpuSection.appendChild(cpuLabel);
    cpuSection.appendChild(cpuBarContainer);
    content.appendChild(cpuSection);

    // RAM
    const ramSection = document.createElement("div");
    ramSection.style.marginBottom = "8px";
    const ramLabel = document.createElement("div");
    ramLabel.textContent = "System RAM (GB):";
    ramLabel.style.marginBottom = "2px";
    const ramBarContainer = document.createElement("div");
    ramBarContainer.style.height = "15px";
    ramBarContainer.style.backgroundColor = "#333";
    ramBarContainer.style.borderRadius = "3px";
    ramBarContainer.style.position = "relative";
    const ramBar = document.createElement("div");
    ramBar.className = "amd-ram-bar";
    ramBar.style.height = "100%";
    ramBar.style.width = "0%";
    ramBar.style.backgroundColor = "#47a0ff";
    ramBar.style.borderRadius = "3px";
    ramBar.style.transition = "width 0.5s ease-out, background-color 0.3s";
    const ramText = document.createElement("div");
    ramText.className = "amd-ram-text";
    ramText.textContent = "0.0 / 0.0 (0%)";
    ramText.style.position = "absolute";
    ramText.style.top = "0";
    ramText.style.left = "5px";
    ramText.style.lineHeight = "15px";
    ramText.style.textShadow = "1px 1px 1px #000";
    ramBarContainer.appendChild(ramBar);
    ramBarContainer.appendChild(ramText);
    ramSection.appendChild(ramLabel);
    ramSection.appendChild(ramBarContainer);
    content.appendChild(ramSection);

    // GPU Utilization
    const gpuSection = document.createElement("div");
    gpuSection.style.marginBottom = "8px";
    const gpuLabel = document.createElement("div");
    gpuLabel.textContent = "GPU Utilization:";
    gpuLabel.style.marginBottom = "2px";
    const gpuBarContainer = document.createElement("div");
    gpuBarContainer.style.height = "15px";
    gpuBarContainer.style.backgroundColor = "#333";
    gpuBarContainer.style.borderRadius = "3px";
    gpuBarContainer.style.position = "relative";
    const gpuBar = document.createElement("div");
    gpuBar.className = "amd-gpu-utilization-bar";
    gpuBar.style.height = "100%";
    gpuBar.style.width = "0%";
    gpuBar.style.backgroundColor = "#47a0ff";
    gpuBar.style.borderRadius = "3px";
    gpuBar.style.transition = "width 0.5s ease-out, background-color 0.3s";
    const gpuText = document.createElement("div");
    gpuText.className = "amd-gpu-utilization-text";
    gpuText.textContent = "0%";
    gpuText.style.position = "absolute";
    gpuText.style.top = "0";
    gpuText.style.left = "5px";
    gpuText.style.lineHeight = "15px";
    gpuText.style.textShadow = "1px 1px 1px #000";
    gpuBarContainer.appendChild(gpuBar);
    gpuBarContainer.appendChild(gpuText);
    gpuSection.appendChild(gpuLabel);
    gpuSection.appendChild(gpuBarContainer);
    content.appendChild(gpuSection);

    // VRAM
    const vramSection = document.createElement("div");
    vramSection.style.marginBottom = "8px";
    const vramLabel = document.createElement("div");
    vramLabel.textContent = "VRAM Usage (GB):";
    vramLabel.style.marginBottom = "2px";
    const vramBarContainer = document.createElement("div");
    vramBarContainer.style.height = "15px";
    vramBarContainer.style.backgroundColor = "#333";
    vramBarContainer.style.borderRadius = "3px";
    vramBarContainer.style.position = "relative";
    const vramBar = document.createElement("div");
    vramBar.className = "amd-vram-bar";
    vramBar.style.height = "100%";
    vramBar.style.width = "0%";
    vramBar.style.backgroundColor = "#47a0ff";
    vramBar.style.borderRadius = "3px";
    vramBar.style.transition = "width 0.5s ease-out, background-color 0.3s";
    const vramText = document.createElement("div");
    vramText.className = "amd-vram-text";
    vramText.textContent = "0.0 / 0.0 (0%)";
    vramText.style.position = "absolute";
    vramText.style.top = "0";
    vramText.style.left = "5px";
    vramText.style.lineHeight = "15px";
    vramText.style.textShadow = "1px 1px 1px #000";
    vramBarContainer.appendChild(vramBar);
    vramBarContainer.appendChild(vramText);
    vramSection.appendChild(vramLabel);
    vramSection.appendChild(vramBarContainer);
    content.appendChild(vramSection);

    // GTT
    const gttSection = document.createElement("div");
    gttSection.style.marginBottom = "8px";
    const gttLabel = document.createElement("div");
    gttLabel.textContent = "GTT Usage (GB):";
    gttLabel.style.marginBottom = "2px";
    const gttBarContainer = document.createElement("div");
    gttBarContainer.style.height = "15px";
    gttBarContainer.style.backgroundColor = "#333";
    gttBarContainer.style.borderRadius = "3px";
    gttBarContainer.style.position = "relative";
    const gttBar = document.createElement("div");
    gttBar.className = "amd-gtt-bar";
    gttBar.style.height = "100%";
    gttBar.style.width = "0%";
    gttBar.style.backgroundColor = "#47a0ff";
    gttBar.style.borderRadius = "3px";
    gttBar.style.transition = "width 0.5s ease-out, background-color 0.3s";
    const gttText = document.createElement("div");
    gttText.className = "amd-gtt-text";
    gttText.textContent = "0.0 / 0.0 (0%)";
    gttText.style.position = "absolute";
    gttText.style.top = "0";
    gttText.style.left = "5px";
    gttText.style.lineHeight = "15px";
    gttText.style.textShadow = "1px 1px 1px #000";
    gttBarContainer.appendChild(gttBar);
    gttBarContainer.appendChild(gttText);
    gttSection.appendChild(gttLabel);
    gttSection.appendChild(gttBarContainer);
    content.appendChild(gttSection);

    // Temp
    const tempSection = document.createElement("div");
    const tempLabel = document.createElement("div");
    tempLabel.textContent = "GPU Temperature:";
    tempLabel.style.marginBottom = "2px";
    const tempBarContainer = document.createElement("div");
    tempBarContainer.style.height = "15px";
    tempBarContainer.style.backgroundColor = "#333";
    tempBarContainer.style.borderRadius = "3px";
    tempBarContainer.style.position = "relative";
    const tempBar = document.createElement("div");
    tempBar.className = "amd-temp-bar";
    tempBar.style.height = "100%";
    tempBar.style.width = "0%";
    tempBar.style.backgroundColor = "#47a0ff";
    tempBar.style.borderRadius = "3px";
    tempBar.style.transition = "width 0.5s ease-out, background-color 0.3s";
    const tempText = document.createElement("div");
    tempText.className = "amd-temp-text";
    tempText.textContent = "0°C";
    tempText.style.position = "absolute";
    tempText.style.top = "0";
    tempText.style.left = "5px";
    tempText.style.lineHeight = "15px";
    tempText.style.textShadow = "1px 1px 1px #000";
    tempBarContainer.appendChild(tempBar);
    tempBarContainer.appendChild(tempText);
    tempSection.appendChild(tempLabel);
    tempSection.appendChild(tempBarContainer);
    content.appendChild(tempSection);

    // Collapse/close handlers and draggable logic
    let isCollapsed = false;
    collapseButton.addEventListener("click", () => {
        if (isCollapsed) {
            content.style.display = "block";
            collapseButton.innerHTML = "−";
            isCollapsed = false;
        } else {
            content.style.display = "none";
            collapseButton.innerHTML = "+";
            isCollapsed = true;
        }
    });
    closeButton.addEventListener("click", () => {
        container.style.display = "none";
        localStorage.setItem("amd-gpu-monitor-closed", "true");
        try { const compactElem = document.querySelector('.amd-gpu-compact'); if (compactElem) compactElem.style.display = ''; } catch (e) {}
    });

    let isDragging = false;
    let dragOffsetX, dragOffsetY;
    title.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        isDragging = true;
        dragOffsetX = e.clientX - container.offsetLeft;
        dragOffsetY = e.clientY - container.offsetTop;
        e.preventDefault();
    });
    document.addEventListener("mousemove", (e) => {
        if (!isDragging) return;
        const x = e.clientX - dragOffsetX;
        const y = e.clientY - dragOffsetY;
        const maxX = window.innerWidth - container.offsetWidth;
        const maxY = window.innerHeight - container.offsetHeight;
        container.style.left = Math.max(0, Math.min(x, maxX)) + "px";
        container.style.top = Math.max(0, Math.min(y, maxY)) + "px";
        container.style.right = "auto";
    });
    document.addEventListener("mouseup", () => {
        isDragging = false;
        if (container.style.left && container.style.top) {
            localStorage.setItem("amd-gpu-monitor-position", JSON.stringify({
                left: container.style.left,
                top: container.style.top
            }));
        }
    });

    const savedPosition = localStorage.getItem("amd-gpu-monitor-position");
    if (savedPosition) {
        try {
            const { left, top } = JSON.parse(savedPosition);
            container.style.left = left;
            container.style.top = top;
            container.style.right = "auto";
        } catch (e) {}
    }
    if (localStorage.getItem("amd-gpu-monitor-closed") === "true") container.style.display = "none";

    return { container, gpuBar, gpuText, vramBar, vramText, cpuBar, cpuText, tempBar, tempText, gttBar, gttText, ramBar, ramText };
};

// Update the detailed panel with new data
const updatePanelUI = (monitor, data) => {
    if (!monitor || !data) return;
    const now = Date.now();
    if (monitor._lastUpdate && (now - monitor._lastUpdate) < 250) return;
    monitor._lastUpdate = now;
    const gpu = (data.gpus && data.gpus[0]) || {};

    if (monitor.gpuBar && monitor.gpuText) {
        const utilization = gpu.gpu_utilization || 0;
        monitor.gpuBar.style.width = `${utilization}%`;
        monitor.gpuText.textContent = `${utilization}%`;
        if (utilization > 80) monitor.gpuBar.style.backgroundColor = '#ff4d4d';
        else if (utilization > 50) monitor.gpuBar.style.backgroundColor = '#ffad33';
        else monitor.gpuBar.style.backgroundColor = '#47a0ff';
    }

    if (monitor.vramBar && monitor.vramText) {
        const vramPercent = gpu.vram_used_percent || 0;
        const vramUsed = gpu.vram_used || 0;
        const vramTotal = gpu.vram_total || 1;
        monitor.vramBar.style.width = `${vramPercent}%`;
        // Always display VRAM in GB (one decimal)
        const vramUsedGB = (vramUsed / 1024);
        const vramTotalGB = (vramTotal / 1024);
        monitor.vramText.textContent = `${vramUsedGB.toFixed(1)} / ${vramTotalGB.toFixed(1)} (${vramPercent}%)`;
        if (vramPercent > 85) monitor.vramBar.style.backgroundColor = '#ff4d4d';
        else if (vramPercent > 70) monitor.vramBar.style.backgroundColor = '#ffad33';
        else monitor.vramBar.style.backgroundColor = '#47a0ff';
    }

    if (monitor.cpuBar && monitor.cpuText) {
        const cpuUtil = Number(data.cpu_utilization || 0);
        monitor.cpuBar.style.width = `${Math.max(0, Math.min(100, cpuUtil))}%`;
        monitor.cpuText.textContent = `${cpuUtil}%`;
        if (cpuUtil > 90) monitor.cpuBar.style.backgroundColor = '#ff4d4d';
        else if (cpuUtil > 60) monitor.cpuBar.style.backgroundColor = '#ffad33';
        else monitor.cpuBar.style.backgroundColor = '#47a0ff';
    }

    if (monitor.gttBar && monitor.gttText) {
        const rawTotal = Number((data.gpus && data.gpus[0] && data.gpus[0].gtt_total) || 0);
        const rawUsed = Number((data.gpus && data.gpus[0] && data.gpus[0].gtt_used) || 0);
        let gttTotalMB = rawTotal; let gttUsedMB = rawUsed;
        if (rawTotal > 1024 * 1024) gttTotalMB = rawTotal / (1024 * 1024);
        if (rawUsed > 1024 * 1024) gttUsedMB = rawUsed / (1024 * 1024);
        let gttPercent = (data.gpus && data.gpus[0] && typeof data.gpus[0].gtt_used_percent === 'number') ? data.gpus[0].gtt_used_percent : (gttTotalMB > 0 ? Math.round((gttUsedMB / gttTotalMB) * 100) : 0);
        monitor.gttBar.style.width = `${gttPercent}%`;
        // Always display GTT in GB (one decimal)
        const gttUsedGB = (gttUsedMB / 1024);
        const gttTotalGB = (gttTotalMB / 1024);
        monitor.gttText.textContent = `${gttUsedGB.toFixed(1)} / ${gttTotalGB.toFixed(1)} (${gttPercent}%)`;
        if (gttPercent > 85) monitor.gttBar.style.backgroundColor = '#ff4d4d';
        else if (gttPercent > 70) monitor.gttBar.style.backgroundColor = '#ffad33';
        else monitor.gttBar.style.backgroundColor = '#47a0ff';
    }

    if (monitor.tempBar && monitor.tempText) {
        const temp = gpu.gpu_temperature || 0;
        const tempPercent = Math.min(temp, 100);
        monitor.tempBar.style.width = `${tempPercent}%`;
        monitor.tempText.textContent = `${temp}°C`;
        if (temp > 80) monitor.tempBar.style.backgroundColor = '#ff4d4d';
        else if (temp > 60) monitor.tempBar.style.backgroundColor = '#ffad33';
        else monitor.tempBar.style.backgroundColor = '#47a0ff';
    }

    if (monitor.ramBar && monitor.ramText) {
        const usedMB = Number(data.system_ram_used || 0);
        const totalMB = Number(data.system_ram_total || 0);
        const percent = Number(data.system_ram_used_percent || (totalMB>0?Math.round((usedMB/totalMB)*100):0));
        monitor.ramBar.style.width = `${Math.max(0, Math.min(100, percent))}%`;
        // Always display system RAM in GB (one decimal)
        const usedGB = (usedMB / 1024);
        const totalGB = (totalMB / 1024);
        monitor.ramText.textContent = `${usedGB.toFixed(1)} / ${totalGB.toFixed(1)} (${percent}%)`;
        if (percent > 90) monitor.ramBar.style.backgroundColor = '#ff4d4d';
        else if (percent > 70) monitor.ramBar.style.backgroundColor = '#ffad33';
        else monitor.ramBar.style.backgroundColor = '#47a0ff';
    }
};

// Initialize panel
const main = () => {
    const monitor = createMonitorElement();
    document.body.appendChild(monitor.container);
    // If the panel is visible on start, hide the compact actionbar if present
    const isClosed = localStorage.getItem('amd-gpu-monitor-closed') === 'true';
    if (!isClosed) {
        try { const compactElem = document.querySelector('.amd-gpu-compact'); if (compactElem) compactElem.style.display = 'none'; } catch (e) {}
    }
    if (isClosed) monitor.container.style.display = 'none';
    api.addEventListener("amd_gpu_monitor", (event) => { updatePanelUI(monitor, event.detail); });
};

try { if (app && app.ui && app.ui.loaded) app.ui.loaded.then(main); else setTimeout(main, 200); } catch (e) { setTimeout(main, 200); }

export { createMonitorElement, updatePanelUI };
