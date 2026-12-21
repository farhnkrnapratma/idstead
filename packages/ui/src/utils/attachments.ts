// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import type { Attachment } from 'svelte/attachments';

export function autoResize(value?: string): Attachment<HTMLTextAreaElement> {
    void value;

    return node => {
        const adjustHeight = () => {
            node.style.height = 'auto';
            if (node.scrollHeight > 0) {
                node.style.height = `${node.scrollHeight}px`;
            }
        };

        node.addEventListener('input', adjustHeight);
        node.addEventListener('change', adjustHeight);

        const frame = requestAnimationFrame(adjustHeight);
        const timer1 = setTimeout(adjustHeight, 0);
        const timer2 = setTimeout(adjustHeight, 100);

        const resizeObserver = new ResizeObserver(() => {
            adjustHeight();
        });
        resizeObserver.observe(node);

        return () => {
            node.removeEventListener('input', adjustHeight);
            node.removeEventListener('change', adjustHeight);
            cancelAnimationFrame(frame);
            clearTimeout(timer1);
            clearTimeout(timer2);
            resizeObserver.disconnect();
        };
    };
}

export const staggerChildren: Attachment<HTMLElement> = node => {
    const assignIndices = () => {
        Array.from(node.children).forEach((child, i) => {
            (child as HTMLElement).style.setProperty('--stagger-i', String(i));
        });
    };

    assignIndices();

    const observer = new MutationObserver(assignIndices);
    observer.observe(node, { childList: true });

    return () => {
        observer.disconnect();
    };
};

export function portal(target: HTMLElement | string = 'body'): Attachment<HTMLElement> {
    return node => {
        const targetEl =
            (typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target) ??
            document.body;
        targetEl.appendChild(node);

        return () => {
            node.remove();
        };
    };
}
