# sea-g2p 0.10.0: WebAssembly build

Byte-based loader for the browser. Phonemization logic and dictionary data are unchanged.
The native path-based constructors still work.

## Files changed (relative to sea_g2p-0.10.0)

- `Cargo.toml`: features `default = ["python", "mmap", "parallel"]`. New `mmap`
  (memmap2), `parallel` (rayon), and `wasm` features. `memmap2` and `rayon` are
  optional. `python` implies `parallel`. `[[example]] sg_check` needs `wasm`.
- `src/core/dict.rs`: the mmap is now `Arc<DictBytes>`, where `DictBytes` is
  `Owned(Vec<u8>)` or `Mapped(Mmap)` (mmap feature only). Adds
  `PhonemeDict::from_vec(Vec<u8>)`. `PhonemeDict` is `Clone`, and clones share
  the bytes. The path constructor uses `fs::read` when `mmap` is off. Header
  parsing and lookups are unchanged.
- `src/g2p/mod.rs`: adds `G2PEngine::from_dict(PhonemeDict)`. `new(path)` now calls it.
- `src/lang/vi/technical.rs`: adds `init_norm_dict_with(PhonemeDict)`.
- `src/lang/vi/mod.rs`: adds `Normalizer::new_with_dict(lang, PhonemeDict)`.
  `normalize_all` uses rayon only with `parallel`; otherwise it runs sequentially.
- `src/lib.rs`: `pub mod wasm;` under `cfg(feature = "wasm")`.
- `src/wasm.rs` (new): the C ABI below.
- `examples/sg_check.rs` (new): native harness that uses the same byte-based functions.
- `build_wasm.sh` (new): builds the module and stages `sea_g2p.wasm` and `sea_g2p.bin`.
- `NOTES.md` (new): this file.

Build directory `target/` was created by the native build and can be deleted.

## ABI (raw C, `#[no_mangle]`, wasm32)

- `sg_alloc(len: usize) -> *mut u8`: zeroed buffer of `len` bytes in wasm memory. NULL on panic.
- `sg_free(ptr: *mut u8, len: usize)`: frees a buffer from `sg_alloc`, `sg_run` or `sg_last_error`.
- `sg_init(dict_ptr: *const u8, dict_len: usize) -> i32`: copies the dictionary, builds the
  vi normalizer and G2P engine. Returns 0 on success, -1 for a null pointer, -2 for a
  rejected dictionary, -3 on panic. Calling it again is a no-op.
- `sg_run(text_ptr: *const u8, text_len: usize, punc_norm: i32) -> u64`: UTF-8 in,
  phonemes out as `(ptr << 32) | len`. Free with `sg_free(ptr, len)`. Returns 0 on error.
  Empty input returns "". Otherwise: `normalize(text, punc_norm != 0)`, then `phonemize`.
- `sg_last_error() -> u64`: packed UTF-8 message (free with `sg_free`), or 0 if the last call succeeded.
- `sg_punc_norm(text_ptr: *const u8, text_len: usize) -> u64`: the sea-g2p `punc_norm` rule alone (no dictionary needed). Same packing. The VieNeu emotion path applies it to the whole chunk.

In JS, the packed u64 arrives as a BigInt. Use `Number(p >> 32n)` for the pointer and
`Number(p & 0xffffffffn)` for the length.

## Native verification

Harness: `examples/sg_check.rs`, built with `--no-default-features --features wasm`.
It reads `sea_g2p.bin` with `std::fs`, calls `init_from_bytes`, then `run_text` for
each input with `punc_norm` off and on. Reference: the official `sea-g2p==0.10.0`
wheel in a venv, calling `SEAPipeline(lang="vi").run(text, punc_norm=...)`.

- The source-tree `sea_g2p.bin` and the wheel's `sea_g2p.bin` are byte-identical
  (SHA-256 `4346e690d0711ebc5231e7a42c5c88aaf6e40377e894b4617c018fd81c6f4096`).
- Result: **92/92 identical**, covering 46 inputs x `punc_norm` False/True. The inputs
  include numbers, decimals, percentages, dates and times, URLs, emails, English code-switching,
  math, short sentences, a long paragraph, and the empty string.
- Regression, default features (pyo3, mmap, rayon): all 13 integration test
  binaries pass (`cargo test --release --tests -j 1`). `--features capi` builds.

## wasm compile status: UNVERIFIED

`rustup target add wasm32-unknown-unknown` failed in the build sandbox. The proxy
refused `static.rust-lang.org` with a policy denial (403), so the target
std could not be installed. No `.wasm` was produced, and `cargo check --target`
was not run. The wasm-feature build was checked natively, so it has no pyo3, memmap2,
or rayon dependency. Run `./build_wasm.sh` on a machine with network access to
confirm.

Known wasm caveats, not yet exercised:
- Panic strategy: on stable `wasm32-unknown-unknown`, panics abort (trap), so the
  `catch_unwind` wrappers cannot convert panics to error codes there.
- `sg_init` copies the dictionary, so peak wasm memory is about two dictionary sizes
  (about 124 MB) until the host's input buffer is freed. Linear memory does not shrink.
- `HashMap`'s default hasher on `wasm32-unknown-unknown` has not been exercised.

## build_wasm.sh

Requires `cargo` and `rustup`. It runs `rustup target add`, then
`cargo build --release --target wasm32-unknown-unknown --no-default-features --features wasm`.
It copies `sea_g2p_rs.wasm` to `OUT_DIR/sea_g2p.wasm` and the dictionary to `OUT_DIR/sea_g2p.bin`.
The dictionary comes from `python/sea_g2p/sea_g2p.bin` if present, otherwise from the
0.10.0 wheel. `OUT_DIR` defaults to `../../public/vieneu` relative to the script, or
the first argument.

## punc_norm check

`apply_punc_norm` (used by `sg_punc_norm`) matches the Python `sea_g2p.punc_norm` on 8 sample sentences, including short, long, trailing-ellipsis and spaced-punctuation cases.
