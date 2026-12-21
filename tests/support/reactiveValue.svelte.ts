// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

export function reactiveValue<T>(initial: T) {
    let current = $state(initial);
    return {
        get current() {
            return current;
        },
        set current(next: T) {
            current = next;
        }
    };
}
