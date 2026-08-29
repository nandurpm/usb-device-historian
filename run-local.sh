#!/usr/bin/env sh
# ============================================================
# FILE: run-local.sh
# PURPOSE: Provides the Unix-like shell launcher that forwards local commands to USB Device Historian's Node.js entry point.
# ============================================================

set -eu
node scripts/run-local.mjs "$@"
