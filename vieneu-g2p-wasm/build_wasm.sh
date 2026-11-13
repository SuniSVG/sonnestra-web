#!/usr/bin/env bash
# Build the sea-g2p WebAssembly module and stage it with its dictionary.
#
# Usage:
#   ./build_wasm.sh [OUT_DIR]
#
# OUT_DIR defaults to ../public/vieneu relative to this folder. The script
# writes two files there:
#   sea_g2p.wasm   the wasm32-unknown-unknown module (raw C ABI, see NOTES.md)
#   sea_g2p.bin    the 62 MB phoneme dictionary the host fetches and passes in
#
# The dictionary is taken from python/sea_g2p/sea_g2p.bin in this tree when it
# exists; otherwise it is extracted from the sea-g2p 0.10.0 wheel on PyPI.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT_DIR="${1:-$SCRIPT_DIR/../public/vieneu}"
TARGET="wasm32-unknown-unknown"
PKG_VERSION="0.10.0"
# SHA-256 of sea_g2p.bin in the 0.10.0 wheel. A different file is allowed
# (with a warning) so a locally rebuilt dictionary still works.
EXPECTED_DICT_SHA256="4346e690d0711ebc5231e7a42c5c88aaf6e40377e894b4617c018fd81c6f4096"

sha256_of() {
    if command -v sha256sum >/dev/null 2>&1; then
        sha256sum "$1" | cut -d' ' -f1
    else
        shasum -a 256 "$1" | cut -d' ' -f1
    fi
}

# 1. Toolchain checks.
if ! command -v cargo >/dev/null 2>&1; then
    echo "error: cargo not found. Install Rust from https://rustup.rs and retry." >&2
    exit 1
fi
if ! command -v rustup >/dev/null 2>&1; then
    echo "error: rustup not found. Install it from https://rustup.rs and retry." >&2
    exit 1
fi

# 2. The wasm target (a no-op when it is already installed).
echo "==> rustup target add $TARGET"
rustup target add "$TARGET"

# 3. Build the module: no PyO3, no memmap2, no rayon.
echo "==> cargo build (release, $TARGET, --no-default-features --features wasm)"
cd "$SCRIPT_DIR"
cargo build --release --target "$TARGET" --no-default-features --features wasm

WASM_SRC="$SCRIPT_DIR/target/$TARGET/release/sea_g2p_rs.wasm"
if [ ! -f "$WASM_SRC" ]; then
    echo "error: expected $WASM_SRC after the build, not found." >&2
    exit 1
fi

# 4. Locate the dictionary.
DICT_SRC="$SCRIPT_DIR/python/sea_g2p/sea_g2p.bin"
TMP_DIR=""
if [ ! -f "$DICT_SRC" ]; then
    if ! command -v python3 >/dev/null 2>&1; then
        echo "error: python3 is needed to extract the dictionary from the wheel." >&2
        exit 1
    fi
    TMP_DIR="$(mktemp -d)"
    trap 'if [ -n "$TMP_DIR" ]; then rm -rf "$TMP_DIR"; fi' EXIT
    echo "==> pip download sea-g2p==$PKG_VERSION (wheel only, to get sea_g2p.bin)"
    python3 -m pip download "sea-g2p==$PKG_VERSION" --no-deps -d "$TMP_DIR/wheel"
    DICT_SRC="$TMP_DIR/sea_g2p.bin"
    python3 - "$TMP_DIR/wheel" "$DICT_SRC" <<'PY'
import glob, sys, zipfile
wheel_dir, out_path = sys.argv[1], sys.argv[2]
wheels = glob.glob(wheel_dir + "/sea_g2p-*.whl")
if len(wheels) != 1:
    sys.exit(f"expected exactly one sea_g2p wheel, found {len(wheels)}")
with zipfile.ZipFile(wheels[0]) as archive:
    data = archive.read("sea_g2p/sea_g2p.bin")
with open(out_path, "wb") as out:
    out.write(data)
PY
fi

DICT_SHA="$(sha256_of "$DICT_SRC")"
if [ "$DICT_SHA" != "$EXPECTED_DICT_SHA256" ]; then
    echo "warning: sea_g2p.bin sha256 is $DICT_SHA, not the 0.10.0 wheel value." >&2
    echo "         Continuing with the dictionary you have." >&2
fi

# 5. Stage both files.
mkdir -p "$OUT_DIR"
cp "$WASM_SRC" "$OUT_DIR/sea_g2p.wasm"
cp "$DICT_SRC" "$OUT_DIR/sea_g2p.bin"

echo "==> wrote:"
ls -l "$OUT_DIR/sea_g2p.wasm" "$OUT_DIR/sea_g2p.bin"
