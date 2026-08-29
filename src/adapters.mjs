/*
 * ============================================================
 * FILE: adapters.mjs
 * PURPOSE: Collects supported platform observations for USB Device Historian and provides explicit safe fallbacks where collection is unavailable.
 * ============================================================
 */

import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { parseLinuxLsusb, parseMacUsbTree, parseWindowsDevices } from "./normalize.mjs";

const run = promisify(execFile);

export async function collectLinux() {
  const { stdout } = await run("lsusb", [], { maxBuffer: 2_000_000 });
  return parseLinuxLsusb(stdout);
}

export async function collectWindows() {
  const command = "Get-PnpDevice -PresentOnly | Where-Object {$_.InstanceId -match 'USB'} | Select-Object FriendlyName,Manufacturer,Class,PNPClass,InstanceId | ConvertTo-Json -Depth 3";
  const { stdout } = await run("powershell.exe", ["-NoProfile", "-Command", command], { maxBuffer: 2_000_000 });
  return parseWindowsDevices(JSON.parse(stdout || "[]"));
}

export async function collectMacos() {
  const { stdout } = await run("system_profiler", ["SPUSBDataType", "-json"], { maxBuffer: 4_000_000 });
  return parseMacUsbTree(JSON.parse(stdout).SPUSBDataType ?? []);
}

export async function collectPlatform(platform = process.platform) {
  try {
    if (platform === "linux") return { devices: await collectLinux(), source: "linux", warning: null };
    if (platform === "win32") return { devices: await collectWindows(), source: "windows", warning: null };
    if (platform === "darwin") return { devices: await collectMacos(), source: "macos", warning: null };
    return { devices: [], source: platform, warning: `USB collection is not implemented for ${platform}. Use --demo to explore the local workflow.` };
  } catch (error) {
    return { devices: [], source: platform, warning: `USB collection could not run: ${error instanceof Error ? error.message : "unknown adapter error"}` };
  }
}

export async function collectDemo(path) {
  return JSON.parse(await readFile(path, "utf8"));
}
