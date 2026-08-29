#!/usr/bin/env node
/*
 * ============================================================
 * FILE: cli.mjs
 * PURPOSE: Implements USB Device Historian's command-line interface and coordinates validation, persistence, report generation, and local serving.
 * ============================================================
 */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { collectDemo, collectPlatform } from "./adapters.mjs";
import { normalizeUsbRecord } from "./normalize.mjs";
import { UsbHistoryStore } from "./store.mjs";

const usage = `USB Device Historian — local-only USB observation history

Usage:
  usb-device-historian collect [--db PATH] [--demo]
  usb-device-historian devices [--search TERM] [--db PATH]
  usb-device-historian device <id> [--db PATH]
  usb-device-historian timeline [device-id] [--db PATH]
  usb-device-historian export --format json|csv --out PATH [--db PATH]
  usb-device-historian watch [--interval 60] [--db PATH]

Watch runs in the foreground only while this terminal remains open. It does not create an automatic background service or send device data anywhere.`;
function options(args) {
  const values = new Map(),
    flags = new Set(),
    positional = [];
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (!token.startsWith("--")) {
      positional.push(token);
      continue;
    }
    if (token === "--demo") {
      flags.add(token);
      continue;
    }
    const [key, inline] = token.split("=", 2);
    const value = inline ?? args[++i];
    values.set(key, value);
  }
  return { values, flags, positional };
}
function value(input, key, fallback) {
  return input.values.get(key) ?? fallback;
}
function print(data) {
  process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
}
async function collect(input, store) {
  const demo = input.flags.has("--demo");
  const collected = demo
    ? {
        devices: (await collectDemo(resolve("fixtures/demo-records.json"))).map(
          (record) => normalizeUsbRecord(record, "demo"),
        ),
        source: "demo",
        warning: null,
      }
    : await collectPlatform();
  const result = store.recordSnapshot(collected.devices);
  print({
    ...result,
    source: collected.source,
    warning: collected.warning,
    devices: collected.devices,
  });
  return collected.warning ? 0 : 0;
}
function csv(rows) {
  const columns = [
    "id",
    "name",
    "manufacturer",
    "vendor_id",
    "product_id",
    "category",
    "first_seen",
    "last_seen",
    "observation_count",
    "connected",
  ];
  return [
    columns.join(","),
    ...rows.map((row) =>
      columns.map((column) => JSON.stringify(row[column] ?? "")).join(","),
    ),
  ].join("\n");
}
async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (!command || command === "--help" || command === "help")
    return process.stdout.write(`${usage}\n`);
  const input = options(args);
  const databasePath = resolve(value(input, "--db", "usb-device-historian.sqlite"));
  await mkdir(dirname(databasePath), { recursive: true });
  const store = new UsbHistoryStore(databasePath);
  try {
    if (command === "collect") return await collect(input, store);
    if (command === "devices")
      return print(store.list(value(input, "--search", "")));
    if (command === "device") return print(store.detail(input.positional[0]));
    if (command === "timeline")
      return print(store.timeline(input.positional[0]));
    if (command === "export") {
      const rows = store.list(""),
        format = value(input, "--format", "json"),
        output = resolve(value(input, "--out", `usb-devices.${format}`));
      await mkdir(dirname(output), { recursive: true });
      await writeFile(
        output,
        format === "csv"
          ? `${csv(rows)}\n`
          : `${JSON.stringify(rows, null, 2)}\n`,
      );
      return print({ output, format, records: rows.length });
    }
    if (command === "watch") {
      const seconds = Number(value(input, "--interval", "60"));
      if (!Number.isInteger(seconds) || seconds < 30)
        throw new Error(
          "--interval must be an integer of at least 30 seconds.",
        );
      await collect(input, store);
      process.stderr.write(
        `Watching in this foreground terminal every ${seconds} seconds. Press Ctrl+C to stop.\n`,
      );
      return setInterval(() => void collect(input, store), seconds * 1000);
    }
    throw new Error(`Unknown command: ${command}`);
  } finally {
    if (command !== "watch") store.close();
  }
}
main().catch((error) => {
  process.stderr.write(`Error: ${error.message}\n`);
  process.exitCode = 1;
});
