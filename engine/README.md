# Soul Core

Milestone 1 builds the native targeting library and the browser module. The browser
uses the checked-in binary so a static server needs no Rust toolchain.
Rebuild from this directory with Rust 1.89.0.

```sh
rustup target add wasm32-unknown-unknown
cargo test --locked
cargo build --locked --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/soul_core.wasm .
```

Pass live chest positions in spawn order followed by the living boss. The caller
must use the reference implementation when the input exceeds capacity.

## Milestone 2 — live targeting

Serve the repository root over HTTP and open /?targeting=rust. Check
`G.targeting.status` for rust, loading, fallback or js. The default URL keeps
the JS reference path. Both paths use the same game state and controls.

Run `node engine/check.mjs` from the repository root for deterministic
comparisons, overflow handling and a synthetic median of seven runs of 5,000
queries. On Node 24 in the development container, 128 actors took 3.767 µs
per JS query and 0.597 µs via Rust including position packing. The adapter also
avoids constructing limb objects, so the difference cannot be attributed
solely to language. This measures neither frame rate nor energy use.

Chromium smoke checks covered damage and dash activation at 844×390 in
all three modes, including a failed module request. Next compare frame times
on matched combat replays and profile rendering before changing the default.
