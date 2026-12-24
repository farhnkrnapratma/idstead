// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: MIT OR Apache-2.0

import { load } from '@mdrs/core/lazy';
import url from '@mdrs/core/wasm?url';

export const loadMdrsEngine = (): Promise<void> => load(url);
