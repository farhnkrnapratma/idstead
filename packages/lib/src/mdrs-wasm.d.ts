// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

declare module '@mdrs/core/wasm' {
    const module: WebAssembly.Module;
    export default module;
}

declare module '@mdrs/core/sanitize/wasm' {
    const module: WebAssembly.Module;
    export default module;
}
