"""Reads amdgpu and host sensors straight out of sysfs.

Everything the panel polls comes from /sys, so a refresh costs a handful of
small file reads and never spawns a process. amd-smi is only used once at
startup for the marketing name, which sysfs does not expose.
"""

import glob
import json
import os
import re
import subprocess

import psutil

CARD_RE = re.compile(r"card\d+$")

_PROC = psutil.Process()

# Host package temperature, in the order we prefer to read it.
CPU_TEMP_SOURCES = (("k10temp", "Tctl"), ("k10temp", "Tdie"), ("zenpower", "Tdie"), ("coretemp", "Package id 0"))


def _read(path):
    """Read one sysfs value, or None if the node is missing or unreadable.

    A suspended GPU returns -EIO for its activity and clock files, so a failed
    read is a normal state here rather than an error.
    """
    try:
        with open(path) as f:
            return f.read().strip()
    except OSError:
        return None


def _read_int(path):
    raw = _read(path)
    if raw is None:
        return None
    try:
        return int(raw)
    except ValueError:
        return None


def _market_name(bdf):
    """Ask amd-smi for the marketing name and gfx target once at startup."""
    try:
        out = subprocess.run(["amd-smi", "static", "--json"], capture_output=True, text=True, timeout=10)
    except (OSError, subprocess.TimeoutExpired):
        return None, None
    if out.returncode != 0:
        return None, None
    try:
        cards = json.loads(out.stdout)["gpu_data"]
    except (json.JSONDecodeError, KeyError, TypeError):
        return None, None
    for card in cards:
        asic = card.get("asic", {})
        if bdf and card.get("bus", {}).get("bdf", "").endswith(bdf):
            return asic.get("market_name"), asic.get("target_graphics_version")
    return None, None


class Gpu:
    """One amdgpu card, with its sysfs node paths resolved up front."""

    def __init__(self, device_path):
        self.path = device_path
        hwmon = glob.glob(os.path.join(device_path, "hwmon", "hwmon*"))
        self.hwmon = hwmon[0] if hwmon else None

        self.vram_total = _read_int(os.path.join(device_path, "mem_info_vram_total")) or 0
        self.gtt_total = _read_int(os.path.join(device_path, "mem_info_gtt_total")) or 0

        # An APU carves a token VRAM window out of system RAM and serves real
        # allocations from GTT. The totals are fixed at driver load, so this is
        # decided once here and never re-evaluated while polling.
        self.unified = self.gtt_total > self.vram_total

        bdf = os.path.basename(os.path.realpath(device_path))
        self.name, self.gfx = _market_name(bdf)
        if not self.name:
            self.name = "AMD GPU"

        self.temp_sensors = {}
        self.clock_sensors = {}
        if self.hwmon:
            for label_path in sorted(glob.glob(os.path.join(self.hwmon, "temp*_label"))):
                label = _read(label_path)
                if label:
                    self.temp_sensors[label] = label_path.replace("_label", "_input")
            for label_path in sorted(glob.glob(os.path.join(self.hwmon, "freq*_label"))):
                label = _read(label_path)
                if label:
                    self.clock_sensors[label] = label_path.replace("_label", "_input")

    def read(self):
        stats = {
            "name": self.name,
            "gfx": self.gfx,
            "unified": self.unified,
            "busy": _read_int(os.path.join(self.path, "gpu_busy_percent")),
            "vram_used": _read_int(os.path.join(self.path, "mem_info_vram_used")) or 0,
            "vram_total": self.vram_total,
            "gtt_used": _read_int(os.path.join(self.path, "mem_info_gtt_used")) or 0,
            "gtt_total": self.gtt_total,
            "temps": {},
            "clocks": {},
            "power": None,
        }

        for label, path in self.temp_sensors.items():
            millidegrees = _read_int(path)
            if millidegrees is not None:
                stats["temps"][label] = round(millidegrees / 1000, 1)

        for label, path in self.clock_sensors.items():
            hertz = _read_int(path)
            if hertz is not None:
                stats["clocks"][label] = round(hertz / 1_000_000)

        if self.hwmon:
            microwatts = _read_int(os.path.join(self.hwmon, "power1_average"))
            if microwatts is None:
                microwatts = _read_int(os.path.join(self.hwmon, "power1_input"))
            if microwatts is not None:
                stats["power"] = round(microwatts / 1_000_000, 1)

        return stats


def find_gpus():
    """Every amdgpu render node on the system, in card order."""
    cards = []
    for link in sorted(glob.glob("/sys/class/drm/card*")):
        if not CARD_RE.match(os.path.basename(link)):
            continue
        device_path = os.path.join(link, "device")
        if os.path.isfile(os.path.join(device_path, "mem_info_vram_total")):
            cards.append(Gpu(device_path))
    return cards


def _cpu_temp():
    sensors = psutil.sensors_temperatures()
    for chip, label in CPU_TEMP_SOURCES:
        for reading in sensors.get(chip, ()):
            if reading.label == label:
                return round(reading.current, 1)
    return None


def read_host():
    """CPU and system memory, plus this process's resident size."""
    memory = psutil.virtual_memory()
    swap = psutil.swap_memory()
    freq = psutil.cpu_freq()
    return {
        "cpu_percent": psutil.cpu_percent(interval=None),
        "cpu_per_core": psutil.cpu_percent(interval=None, percpu=True),
        "cpu_cores": psutil.cpu_count(logical=False),
        "cpu_threads": psutil.cpu_count(),
        "cpu_clock": round(freq.current) if freq else None,
        "cpu_temp": _cpu_temp(),
        "ram_used": memory.used,
        "ram_total": memory.total,
        "swap_used": swap.used,
        "swap_total": swap.total,
        "process_rss": _PROC.memory_info().rss,
    }
