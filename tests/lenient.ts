// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

function text(width: number, seed: number, key: PropertyKey | undefined) {
    const name = typeof key === 'string' ? key : '';
    if (/time_?zone$/i.test(name)) return 'UTC';
    if (width === 0) return '';
    if (/(url|href|src)$/i.test(name)) return `https://example.com/${seed}`;
    return new Date(Date.UTC(2026, 0, 1 + seed)).toISOString();
}

export function lenient(width = 0, seed = 0, key?: PropertyKey): unknown {
    const children = new Map<PropertyKey, unknown>();
    let items: unknown[] | undefined;
    const child = (name: PropertyKey) => {
        if (!children.has(name)) children.set(name, lenient(width, seed, name));
        return children.get(name);
    };
    return new Proxy(() => {}, {
        get(_, name) {
            if (name === Symbol.toPrimitive)
                return (hint: string) =>
                    hint === 'number' ? (width === 0 ? 0 : seed) : text(width, seed, key);
            if (name === Symbol.iterator)
                return function* () {
                    items ??= Array.from({ length: width }, (_, index) =>
                        lenient(width, seed * (width + 1) + index + 1)
                    );
                    yield* items;
                };
            if (name === 'then') return undefined;
            if (name === 'length') return width;
            if (name === 'toJSON') return () => ({});
            return child(name);
        },
        apply: () => lenient(width, seed),
        has: () => true
    });
}
