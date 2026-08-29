/*
 * ============================================================
 * FILE: normalize.mjs
 * PURPOSE: Normalizes platform-specific observations into USB Device Historian's stable records and derives summaries or recommendations.
 * ============================================================
 */

import { createHash } from "node:crypto";

function clean(value, fallback = "Unknown") { return typeof value === "string" && value.trim() ? value.trim() : fallback; }
function identifier(value) { const match = String(value ?? "").match(/[0-9a-f]{4}/i); return match ? match[0].toLowerCase() : null; }

export function normalizeUsbRecord(raw, source = "unknown") {
  const vendorId = identifier(raw.vendorId ?? raw.vendor_id ?? raw.vid);
  const productId = identifier(raw.productId ?? raw.product_id ?? raw.pid);
  const name = clean(raw.name ?? raw.product ?? raw.productName);
  const manufacturer = clean(raw.manufacturer ?? raw.vendor ?? raw.vendorName);
  const category = clean(raw.category ?? raw.class ?? raw.deviceClass, "USB device");
  const stableKey = `${source}|${vendorId ?? "unknown"}|${productId ?? "unknown"}|${name.toLowerCase()}|${manufacturer.toLowerCase()}`;
  return { id: createHash("sha256").update(stableKey).digest("hex").slice(0, 20), name, manufacturer, vendorId, productId, category, source };
}

export function parseLinuxLsusb(output) {
  return output.split(/\r?\n/).filter(Boolean).map(line => {
    const match = line.match(/^Bus\s+\d+\s+Device\s+\d+:\s+ID\s+([0-9a-f]{4}):([0-9a-f]{4})\s*(.*)$/i);
    if (!match) return null;
    const label = match[3]?.trim() || "Unknown USB device";
    const [manufacturer = "Unknown", ...rest] = label.split(/\s+/);
    return normalizeUsbRecord({ vendorId: match[1], productId: match[2], manufacturer, name: rest.join(" ") || label, category: "USB device" }, "linux");
  }).filter(Boolean);
}

export function parseWindowsDevices(items) {
  return (Array.isArray(items) ? items : [items]).filter(Boolean).map(item => {
    const instance = String(item.InstanceId ?? item.instanceId ?? "");
    const match = instance.match(/VID_([0-9A-F]{4}).*PID_([0-9A-F]{4})/i);
    return normalizeUsbRecord({ vendorId: match?.[1], productId: match?.[2], name: item.FriendlyName ?? item.Name, manufacturer: item.Manufacturer, category: item.Class ?? item.PNPClass }, "windows");
  });
}

export function parseMacUsbTree(payload) {
  const found = [];
  const visit = value => {
    if (!value || typeof value !== "object") return;
    const product = value._name ?? value.product_name;
    const vendor = value.manufacturer ?? value.vendor_name;
    if (product || value.vendor_id || value.product_id) found.push(normalizeUsbRecord({ name: product, manufacturer: vendor, vendorId: value.vendor_id, productId: value.product_id, category: value.device_class ?? "USB device" }, "macos"));
    for (const child of value._items ?? []) visit(child);
  };
  for (const item of Array.isArray(payload) ? payload : [payload]) visit(item);
  return found;
}
