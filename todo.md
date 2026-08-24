# Project TODO

- [x] Add normalized Windows, Linux, macOS, and simulated USB observation adapters with graceful unsupported-platform handling.
- [x] Add local SQLite device/event history with first/last seen values, observation counts, and connection/disconnection detection.
- [x] Add search, device detail, timeline, JSON/CSV export, and foreground polling commands.
- [x] Add portable Linux and Windows launchers, configurable database paths, privacy documentation, and demo records.
- [x] Add tests for normalization, duplicate-event handling, database persistence, adapter failure, and unsupported platforms.
- [ ] Validate the CLI, create a private GitHub repository, and push the completed project.
- [x] Fix boolean command-line flag parsing and reverify simulated collection with a custom SQLite path.
- [x] Create a missing parent directory for explicit local SQLite paths before opening the history store.
