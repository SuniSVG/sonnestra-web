//! Native check of the byte-based path the wasm exports use.
//!
//! Reads the dictionary with `std::fs` (the browser would fetch it instead),
//! hands the bytes to `init_from_bytes`, then phonemizes every input with
//! `punc_norm` off and on. Inputs and outputs are hex-encoded UTF-8, one per
//! line, so no escaping is needed.
//!
//! usage: sg_check <sea_g2p.bin> <inputs.hex>
//!   prints two lines per input: punc_norm=false, then punc_norm=true

use sea_g2p_rs::wasm;

fn decode_hex(s: &str) -> Vec<u8> {
    (0..s.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&s[i..i + 2], 16).expect("bad hex"))
        .collect()
}

fn encode_hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.len() != 3 {
        eprintln!("usage: sg_check <sea_g2p.bin> <inputs.hex>");
        std::process::exit(2);
    }
    let dict = std::fs::read(&args[1]).expect("cannot read dictionary");
    wasm::init_from_bytes(dict).expect("init_from_bytes failed");

    let inputs = std::fs::read_to_string(&args[2]).expect("cannot read inputs");
    for line in inputs.lines() {
        let text = String::from_utf8(decode_hex(line.trim())).expect("input is not UTF-8");
        for punc_norm in [false, true] {
            let out = wasm::run_text(&text, punc_norm).expect("run_text failed");
            println!("{}", encode_hex(out.as_bytes()));
        }
    }
}
