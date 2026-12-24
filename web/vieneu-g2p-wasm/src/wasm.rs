//! Raw C ABI for WebAssembly (`wasm32-unknown-unknown`), built with
//! `cargo build --target wasm32-unknown-unknown --no-default-features --features wasm`.
//!
//! The browser has no filesystem, so the host fetches the phoneme dictionary as
//! bytes and hands them over with [`sg_init`]. Text goes in as UTF-8 and the
//! phonemes come back as UTF-8, both in wasm linear memory.
//!
//! Calling sequence from JavaScript:
//!
//! ```js
//! // 1. copy the dictionary into wasm memory, initialise, free the input copy
//! const p = exports.sg_alloc(dict.length);
//! new Uint8Array(memory.buffer, p, dict.length).set(dict);
//! const rc = exports.sg_init(p, dict.length);        // 0 = ok
//! exports.sg_free(p, dict.length);
//!
//! // 2. phonemize: UTF-8 text in, packed (ptr, len) out
//! const bytes = new TextEncoder().encode(text);
//! const tp = exports.sg_alloc(bytes.length);
//! new Uint8Array(memory.buffer, tp, bytes.length).set(bytes);
//! const packed = exports.sg_run(tp, bytes.length, 1); // BigInt, 0n = error
//! exports.sg_free(tp, bytes.length);
//! const ptr = Number(packed >> 32n), len = Number(packed & 0xffffffffn);
//! const phonemes = new TextDecoder().decode(new Uint8Array(memory.buffer, ptr, len));
//! exports.sg_free(ptr, len);
//! ```
//!
//! Ownership: every buffer handed to the host is allocated in wasm memory and
//! must be released with [`sg_free`] using the same length. `sg_init` copies the
//! dictionary, so the host may free its input buffer right after the call.
//!
//! Packing: `sg_run` and `sg_last_error` return `(ptr << 32) | len`. This is
//! only valid on wasm32, where pointers are 32 bits wide.
//!
//! Panics: on stable `wasm32-unknown-unknown` the panic strategy is `abort`, so
//! a panic traps instead of unwinding into `catch_unwind`. The wrappers below
//! still turn panics into error codes on targets that can unwind.

use std::panic::{catch_unwind, AssertUnwindSafe};
use std::sync::{Mutex, OnceLock};

use crate::core::dict::PhonemeDict;
use crate::g2p::G2PEngine;
use crate::lang::vi::Normalizer;

/// The Vietnamese pipeline, built once by [`init_from_bytes`]. It mirrors the
/// Python `SEAPipeline(lang="vi")`: a normalizer and a G2P engine over one
/// dictionary.
struct Pipeline {
    normalizer: Normalizer,
    engine: G2PEngine,
}

static PIPELINE: OnceLock<Pipeline> = OnceLock::new();
static LAST_ERROR: Mutex<Option<String>> = Mutex::new(None);

fn set_error(message: impl Into<String>) {
    if let Ok(mut slot) = LAST_ERROR.lock() {
        *slot = Some(message.into());
    }
}

fn clear_error() {
    if let Ok(mut slot) = LAST_ERROR.lock() {
        *slot = None;
    }
}

/// Load the dictionary from bytes and build the Vietnamese pipeline. Safe to
/// call again: once a pipeline exists, further calls do nothing.
pub fn init_from_bytes(bytes: Vec<u8>) -> Result<(), String> {
    if PIPELINE.get().is_some() {
        return Ok(());
    }
    let dict = PhonemeDict::from_vec(bytes).map_err(|e| format!("cannot load dictionary: {e}"))?;
    let normalizer = Normalizer::new_with_dict("vi", dict.clone());
    let engine = G2PEngine::from_dict(dict);
    let _ = PIPELINE.set(Pipeline { normalizer, engine });
    Ok(())
}

/// Phonemize one text. Same sequence as the Python `SEAPipeline.run` for "vi":
/// an empty input returns "", otherwise normalize (with `punc_norm`) and then
/// phonemize the normalized text.
pub fn run_text(text: &str, punc_norm: bool) -> Result<String, String> {
    let pipeline = PIPELINE.get().ok_or("sg_init has not been called")?;
    if text.is_empty() {
        return Ok(String::new());
    }
    let normalized = pipeline.normalizer.normalize(text, punc_norm);
    Ok(pipeline.engine.phonemize(&normalized))
}

/// Move `bytes` into a boxed slice and return it as a packed `(ptr << 32) | len`.
/// Ownership passes to the caller, who frees it with [`sg_free`].
fn pack(bytes: Vec<u8>) -> u64 {
    let boxed: Box<[u8]> = bytes.into_boxed_slice();
    let len = boxed.len() as u64;
    let ptr = Box::into_raw(boxed) as *mut u8 as usize as u64;
    (ptr << 32) | len
}

/// Borrow `len` bytes at `ptr` as UTF-8 text.
///
/// # Safety
/// When `len > 0`, `ptr` must point to `len` readable bytes that stay valid for
/// the returned borrow.
unsafe fn read_utf8<'a>(ptr: *const u8, len: usize) -> Result<&'a str, String> {
    if len == 0 {
        return Ok("");
    }
    if ptr.is_null() {
        return Err("text pointer is null".into());
    }
    let bytes = unsafe { std::slice::from_raw_parts(ptr, len) };
    std::str::from_utf8(bytes).map_err(|_| "text is not valid UTF-8".to_string())
}

fn finish(result: std::thread::Result<Result<String, String>>, what: &str) -> u64 {
    match result {
        Ok(Ok(text)) => {
            clear_error();
            pack(text.into_bytes())
        }
        Ok(Err(message)) => {
            set_error(format!("{what}: {message}"));
            0
        }
        Err(_) => {
            set_error(format!("{what}: panicked"));
            0
        }
    }
}

/// Allocate `len` zeroed bytes in wasm memory. Returns NULL on panic.
#[no_mangle]
pub extern "C" fn sg_alloc(len: usize) -> *mut u8 {
    catch_unwind(|| {
        let boxed: Box<[u8]> = vec![0u8; len].into_boxed_slice();
        Box::into_raw(boxed) as *mut u8
    })
    .unwrap_or(std::ptr::null_mut())
}

/// Free a buffer from [`sg_alloc`], or a result of [`sg_run`] or
/// [`sg_last_error`]. `len` must be the length it was allocated or returned with.
///
/// # Safety
/// `ptr` and `len` must describe a live buffer from this library, freed once.
#[no_mangle]
pub unsafe extern "C" fn sg_free(ptr: *mut u8, len: usize) {
    if ptr.is_null() {
        return;
    }
    let _ = catch_unwind(AssertUnwindSafe(|| unsafe {
        drop(Box::from_raw(std::ptr::slice_from_raw_parts_mut(ptr, len)));
    }));
}

/// Load the dictionary from `dict_len` bytes at `dict_ptr` (a copy is taken).
/// Returns 0 on success, -1 for a null pointer, -2 for a rejected dictionary,
/// -3 on panic. Call once.
///
/// # Safety
/// `dict_ptr` must point to `dict_len` readable bytes.
#[no_mangle]
pub unsafe extern "C" fn sg_init(dict_ptr: *const u8, dict_len: usize) -> i32 {
    let result = catch_unwind(AssertUnwindSafe(|| {
        if dict_ptr.is_null() {
            set_error("sg_init: dict_ptr is null");
            return -1;
        }
        let bytes = unsafe { std::slice::from_raw_parts(dict_ptr, dict_len) }.to_vec();
        match init_from_bytes(bytes) {
            Ok(()) => {
                clear_error();
                0
            }
            Err(message) => {
                set_error(format!("sg_init: {message}"));
                -2
            }
        }
    }));
    result.unwrap_or_else(|_| {
        set_error("sg_init: panicked");
        -3
    })
}

/// Phonemize the UTF-8 text at `text_ptr`. `punc_norm` non-zero applies the
/// trailing-punctuation rule. Returns a packed `(ptr << 32) | len` for the
/// UTF-8 phonemes (free with [`sg_free`]), or 0 on error.
///
/// # Safety
/// `text_ptr` must point to `text_len` readable bytes.
#[no_mangle]
pub unsafe extern "C" fn sg_run(text_ptr: *const u8, text_len: usize, punc_norm: i32) -> u64 {
    let result = catch_unwind(AssertUnwindSafe(|| {
        let text = unsafe { read_utf8(text_ptr, text_len) }?;
        run_text(text, punc_norm != 0)
    }));
    finish(result, "sg_run")
}

/// The message for the last failing call, as a packed UTF-8 buffer (free with
/// [`sg_free`]), or 0 if the last call succeeded.
#[no_mangle]
pub extern "C" fn sg_last_error() -> u64 {
    let message = LAST_ERROR.lock().ok().and_then(|slot| slot.clone());
    match message {
        Some(text) => pack(text.into_bytes()),
        None => 0,
    }
}

/// Apply the trailing-punctuation rule (sea-g2p `punc_norm`) to the UTF-8 text
/// at `text_ptr`. Needs no dictionary. Returns a packed `(ptr << 32) | len`
/// (free with [`sg_free`]), or 0 on error.
///
/// # Safety
/// `text_ptr` must point to `text_len` readable bytes.
#[no_mangle]
pub unsafe extern "C" fn sg_punc_norm(text_ptr: *const u8, text_len: usize) -> u64 {
    let result = catch_unwind(AssertUnwindSafe(|| {
        let text = unsafe { read_utf8(text_ptr, text_len) }?;
        Ok::<String, String>(crate::punc::apply_punc_norm(text))
    }));
    finish(result, "sg_punc_norm")
}
