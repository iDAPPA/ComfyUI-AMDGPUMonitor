"""AMD GPU Monitor — a live hardware panel for ComfyUI on ROCm.

A background thread samples sysfs once per interval and pushes a snapshot to
the browser over ComfyUI's existing websocket. The same snapshot is served at
/amdgpu_monitor/stats so a freshly opened tab fills in immediately instead of
waiting for the next tick.
"""

import logging
import threading

from aiohttp import web

import comfy.model_management as mm
from server import PromptServer

from . import sensors

EVENT = "amdgpu_monitor.stats"

gpus = sensors.find_gpus()
poll_interval = 1.0

_wake = threading.Event()


def loaded_models():
    """The models ComfyUI currently holds on an accelerator."""
    models = []
    for loaded in list(mm.current_loaded_models):
        patcher = loaded.model
        if patcher is None:
            # The patcher is a weakref; it is gone while the model is freed.
            continue
        size = patcher.model_size()
        resident = patcher.loaded_size()
        models.append({
            "name": type(patcher.model).__name__,
            "device": str(loaded.device),
            "size": size,
            "resident": resident,
            "offloaded": size - resident,
            "active": loaded.currently_used,
        })
    return models


def torch_memory():
    """How torch's caching allocator has carved up the sampling device.

    `cached` is memory torch holds but no tensor is using, which is the usual
    reason a run looks like it leaked memory after finishing.
    """
    device = mm.get_torch_device()
    free, cached = mm.get_free_memory(device, torch_free_too=True)
    total, reserved = mm.get_total_memory(device, torch_total_too=True)
    return {
        "device": str(device),
        "free": free,
        "total": total,
        "reserved": reserved,
        "cached": cached,
        "active": reserved - cached,
    }


def snapshot():
    return {
        "gpus": [gpu.read() for gpu in gpus],
        "host": sensors.read_host(),
        "models": loaded_models(),
        "torch": torch_memory(),
    }


def _poll():
    while not _wake.wait(poll_interval):
        PromptServer.instance.send_sync(EVENT, snapshot())


@PromptServer.instance.routes.get("/amdgpu_monitor/stats")
async def _stats_route(request):
    return web.json_response(snapshot())


class AMDGPUMonitor:
    """Sets the panel's sampling rate and reports the current readings."""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "update_interval": ("FLOAT", {"default": 1.0, "min": 0.1, "max": 10.0, "step": 0.1}),
            },
        }

    RETURN_TYPES = ("STRING",)
    FUNCTION = "monitor_gpu"
    CATEGORY = "AMD GPU"

    def monitor_gpu(self, update_interval):
        global poll_interval
        poll_interval = update_interval

        if not gpus:
            return ("No amdgpu card found",)

        gpu = gpus[0].read()
        pool = "GTT" if gpu["unified"] else "VRAM"
        used = gpu["gtt_used"] if gpu["unified"] else gpu["vram_used"]
        total = gpu["gtt_total"] if gpu["unified"] else gpu["vram_total"]
        temp = max(gpu["temps"].values()) if gpu["temps"] else None
        return (
            f"{gpu['name']}: {gpu['busy'] if gpu['busy'] is not None else '--'}% | "
            f"{pool}: {used / 2**30:.1f}/{total / 2**30:.1f} GiB | "
            f"{temp if temp is not None else '--'}°C | "
            f"{gpu['power'] if gpu['power'] is not None else '--'} W",
        )


NODE_CLASS_MAPPINGS = {
    "AMDGPUMonitor": AMDGPUMonitor,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "AMDGPUMonitor": "AMD GPU Monitor",
}

WEB_DIRECTORY = "web"

if gpus:
    threading.Thread(target=_poll, daemon=True, name="amdgpu-monitor").start()
    logging.info("AMD GPU Monitor: watching %s", ", ".join(gpu.name for gpu in gpus))
else:
    logging.warning("AMD GPU Monitor: no amdgpu card under /sys/class/drm, panel disabled")
