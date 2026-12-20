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
