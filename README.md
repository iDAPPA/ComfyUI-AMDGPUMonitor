# AMD GPU Monitor for ComfyUI

A live hardware panel for ComfyUI on ROCm: GPU load, memory, clocks, power, host
CPU/RAM, and the models ComfyUI currently has loaded. Built for discrete Radeon
cards and for APUs with unified memory such as Strix Halo (gfx1151).

![AMD GPU Monitor Screenshot](./screenshot.png)

## What it shows

**GPU** — load, hottest temperature sensor, package power, shader clock, and a
60-sample load history.

**GPU memory** — the VRAM and GTT pools side by side, always both. On an APU the
VRAM window is a small fixed carve-out that reads near-full by design, while GTT
is system RAM mapped for the GPU and is the number that actually matters; the
panel labels them accordingly.

**Torch allocator** — how much of the device torch is holding, split into memory
in use by tensors and memory it has cached for reuse. Cached memory is the usual
reason VRAM looks occupied after a run finishes.

**Host** — CPU load overall and per thread, package temperature, clock, system
RAM, swap, and ComfyUI's own resident size.

**Loaded models** — every model `comfy.model_management` is holding, with its
size and whether it is resident, idle, or partially offloaded to host memory.

## Installation

```bash
cd /path/to/ComfyUI/custom_nodes
git clone https://github.com/DasPauluteli/ComfyUI-AMDGPUMonitor.git
```

Restart ComfyUI. No configuration is needed.

> If you previously installed the upstream `amdgpumonitor` from the Comfy
> Registry, remove it. Two copies both draw a panel in the same corner and both
> poll, which looks like the panel flickering between two different layouts.

## Requirements

- An AMD GPU on the `amdgpu` kernel driver (Linux)
- ComfyUI with ROCm support
- `amd-smi`, optional, used once at startup for the card's marketing name
  (Arch: `pacman -S amdsmi`)

## Usage

The panel appears in the top-right corner. Drag it by the header, collapse it
with `–`, hide it with `×`. Position and state persist across reloads.

The optional **AMD GPU Monitor** node sets the sampling interval and returns the
current readings as a string, which is handy for logging a run's conditions.

## How it works

All live readings come from `/sys/class/drm/card*/device`, so a refresh is a
handful of small file reads and never spawns a process. A background thread
samples once per interval and pushes the snapshot over ComfyUI's existing
websocket; the same snapshot is served at `/amdgpu_monitor/stats` so a newly
opened tab fills in immediately.

Whether a card uses unified memory is decided once, at startup, from the VRAM
and GTT totals. Those totals are fixed when the driver loads, so the panel's
layout cannot change between refreshes.

## Troubleshooting

**No panel.** Check the ComfyUI log for `AMD GPU Monitor: watching ...`. If it
says no amdgpu card was found, confirm `/sys/class/drm/card0/device/mem_info_vram_total`
(or `card1`, …) exists.

**Panel flickers between two layouts.** You have two copies installed — see the
note under Installation.

**Card shows as "AMD GPU".** `amd-smi` is not installed or not on PATH. Only the
name is affected; every reading still works.

## Credits

- Inspired by the GPU monitoring in [ComfyUI-Crystools](https://github.com/crystian/ComfyUI-Crystools)

## License

MIT License
