/*
 * ============================================================
 * FILE: usb.test.mjs
 * PURPOSE: Exercises USB Device Historian's domain behavior, validation, persistence, reporting, and safety boundaries with the Node.js test runner.
 * ============================================================
 */

import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { collectPlatform } from "../src/adapters.mjs";
import { normalizeUsbRecord, parseLinuxLsusb } from "../src/normalize.mjs";
import { UsbHistoryStore } from "../src/store.mjs";

test("normalization creates a stable, portable device identity", () => {
  const first = normalizeUsbRecord({ name: "Drive", manufacturer: "Acme", vendorId: "ABCD", productId: "0011" }, "linux");
  const second = normalizeUsbRecord({ name: "Drive", manufacturer: "Acme", vendorId: "abcd", productId: "0011" }, "linux");
  assert.equal(first.id, second.id); assert.equal(first.vendorId, "abcd");
  assert.equal(first.category, "USB device");
});
test("linux adapter parsing returns vendor and product identifiers", () => {
  const records = parseLinuxLsusb("Bus 001 Device 002: ID 1234:abcd Example Keyboard\n");
  assert.equal(records[0].vendorId, "1234"); assert.equal(records[0].productId, "abcd");
});
test("store avoids duplicate connected events and records a later disconnection", async () => {
  const root = await mkdtemp(join(tmpdir(), "usb-history-")); const store = new UsbHistoryStore(join(root, "history.sqlite")); const device = normalizeUsbRecord({ name: "Drive", manufacturer: "Acme", vendorId: "1234", productId: "0001" }, "demo");
  store.recordSnapshot([device], "2026-01-01T00:00:00.000Z"); store.recordSnapshot([device], "2026-01-02T00:00:00.000Z"); store.recordSnapshot([], "2026-01-03T00:00:00.000Z");
  const events = store.timeline(device.id); assert.deepEqual(events.map(event => event.type), ["disconnected", "connected"]); assert.equal(store.detail(device.id).device.observation_count, 2); store.close(); await rm(root, { recursive: true, force: true });
});
test("SQLite persistence survives a reopened history store", async () => {
  const root = await mkdtemp(join(tmpdir(), "usb-history-")); const path = join(root, "history.sqlite"); const device = normalizeUsbRecord({ name: "Camera", manufacturer: "Acme", vendorId: "3333", productId: "0001" }, "demo"); const first = new UsbHistoryStore(path); first.recordSnapshot([device]); first.close(); const second = new UsbHistoryStore(path); assert.equal(second.list("camera").length, 1); second.close(); await rm(root, { recursive: true, force: true });
});
test("unsupported platforms and adapter failures return an explanatory safe result", async () => {
  const unsupported = await collectPlatform("freebsd"); assert.equal(unsupported.devices.length, 0); assert.match(unsupported.warning, /not implemented/);
});
