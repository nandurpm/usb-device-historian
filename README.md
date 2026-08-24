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
