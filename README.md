# USB Device Historian

**USB Device Historian** is a local-only, read-only Node.js CLI that builds a SQLite history of USB devices observed on the computer where it is run. It normalizes device names, manufacturer, vendor/product IDs, and category, then records first/last seen times, observation counts, and connection/disconnection events.

> **Privacy boundary:** Device names and identifiers can be sensitive. This release stores them only in the local SQLite file selected by the user, does not upload data, and never changes USB devices, drivers, or operating-system configuration.

| Capability | Local behavior |
|---|---|
| Cross-platform adapters | Linux `lsusb`, Windows PowerShell device query, and macOS System Profiler adapters sit behind one normalized interface. |
| History | SQLite stores first/last seen values, observation counts, connected state, and events. |
| Investigation | Terminal commands support search/filter, one-device detail, and full or device-scoped event timelines. |
| Export | JSON and CSV outputs are written only to a chosen local path. |
| Polling | `watch` runs in the foreground with a minimum 30-second interval and stops with `Ctrl+C`; it does not install a background service. |

## Local Linux and Windows use

Install **Node.js 22+** and pnpm. This is a portable local app, not a hosted website or native installer. It has no Manus production URL.

| Task | Linux / macOS shell | Windows PowerShell or Command Prompt |
|---|---|---|
| Install | `pnpm install` | `pnpm install` |
| Collect observed USB devices | `./run-local.sh collect --db data/usb.sqlite` | `run-local.cmd collect --db data\usb.sqlite` |
| Explore simulated data safely | `./run-local.sh collect --demo --db data/demo.sqlite` | `run-local.cmd collect --demo --db data\demo.sqlite` |
| Search saved devices | `./run-local.sh devices --search keyboard --db data/usb.sqlite` | `run-local.cmd devices --search keyboard --db data\usb.sqlite` |
| Inspect the event timeline | `./run-local.sh timeline --db data/usb.sqlite` | `run-local.cmd timeline --db data\usb.sqlite` |
| Export JSON or CSV | `./run-local.sh export --format csv --out reports/devices.csv --db data/usb.sqlite` | `run-local.cmd export --format csv --out reports\devices.csv --db data\usb.sqlite` |
| Poll while terminal is open | `./run-local.sh watch --interval 60 --db data/usb.sqlite` | `run-local.cmd watch --interval 60 --db data\usb.sqlite` |

The watcher is deliberately a foreground process. For a laptop, run it only while needed; it does not create a hidden recurring task, transmit events, or continue after the terminal closes. If an adapter is unavailable, the CLI reports the failure and leaves any existing history intact. Use `--demo` to explore all features without collecting local device data.

## Commands

```text
usb-device-historian collect [--db PATH] [--demo]
usb-device-historian devices [--search TERM] [--db PATH]
usb-device-historian device <id> [--db PATH]
usb-device-historian timeline [device-id] [--db PATH]
usb-device-historian export --format json|csv --out PATH [--db PATH]
usb-device-historian watch [--interval 60] [--db PATH]
```

## Validation

```bash
pnpm test
pnpm check
pnpm demo
```

The synthetic records under `fixtures/` are explicitly simulated. Tests cover normalized identities, duplicate-event suppression, SQLite persistence, adapter parsing, and unsupported-platform behavior.

## License

MIT. See [LICENSE](LICENSE).

<!-- clear-use-guide -->
## Clear use guide

### Install

Use Node.js 22 or newer, clone this repository, and install its dependencies:

```bash
git clone https://github.com/nandurpm/usb-device-historian.git
cd usb-device-historian
pnpm install
```

### Run it locally

Create a safe synthetic sample first:

```bash
pnpm demo
```

To inspect the current computer's USB history with this local-only tool, run:

```bash
pnpm collect
```

Run these commands on the computer whose device history you intend to inspect. The collection workflow is read-only, but it may need normal local permissions to read platform-provided history.


### Hosting boundary

This repository is intentionally **local-only**. It is not deployed because a hosted service cannot safely inspect USB hardware or device history on your own computer. Use the local commands above instead.

### Windows and Linux

The same Node.js commands work in Windows PowerShell, Windows Command Prompt, and a Linux terminal. Use the platform-specific port command above only when you need a non-default local port.

### Important scope

This project follows its existing local-first and read-only boundaries. Demo/report content is generated or supplied through the documented local workflow; a hosted page does not provide hidden access to your device, private files, hardware, accounts, or network.

## Project structure

| Path | Responsibility |
|---|---|
| [`fixtures/`](fixtures/README.md) | Contains deterministic synthetic input used by USB Device Historian's demonstrations and tests. |
| [`scripts/`](scripts/README.md) | Contains maintained helper entry points used to start or prepare USB Device Historian consistently across local environments. |
| [`src/`](src/README.md) | Contains the production implementation of USB Device Historian: command handling, domain rules, storage, reports, and local serving as applicable. |
| [`tests/`](tests/README.md) | Contains automated regression tests for USB Device Historian's public behavior and important safety constraints. |

Important root files include `package.json` for supported commands, `run-local.sh` and `run-local.cmd` where present for platform launchers, and this README as the primary developer entry point.

## Documentation map

- [`fixtures/README.md`](fixtures/README.md) — Contains deterministic synthetic input used by USB Device Historian's demonstrations and tests.
- [`scripts/README.md`](scripts/README.md) — Contains maintained helper entry points used to start or prepare USB Device Historian consistently across local environments.
- [`src/README.md`](src/README.md) — Contains the production implementation of USB Device Historian: command handling, domain rules, storage, reports, and local serving as applicable.
- [`tests/README.md`](tests/README.md) — Contains automated regression tests for USB Device Historian's public behavior and important safety constraints.

