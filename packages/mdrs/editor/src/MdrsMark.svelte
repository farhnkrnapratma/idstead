<!--
SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama

SPDX-License-Identifier: MIT OR Apache-2.0
-->

<script lang="ts">
    interface Props {
        class?: string;
    }

    let { class: className = '' }: Props = $props();

    const uid = $props.id();
    const maskId = `${uid}-holes`;
    const cogs = Array.from({ length: 32 }, (_, index) => index * 11.25);
    const mounts = [0, 72, 144, 216, 288];
</script>

<svg
    class={className}
    viewBox="0 0 106 106"
    aria-hidden="true">
    <g
        transform="translate(53,53)"
        fill="currentColor"
        stroke="currentColor"
        stroke-linejoin="round">
        <mask id={maskId}>
            <rect
                x="-60"
                y="-60"
                width="120"
                height="120"
                fill="white"
                stroke="none" />
            {#each mounts as angle (angle)}
                <circle
                    cy="-40"
                    r="3"
                    fill="black"
                    stroke="none"
                    transform="rotate({angle})" />
            {/each}
        </mask>
        <g mask="url(#{maskId})">
            <circle
                r="43"
                fill="none"
                stroke-width="9" />
            {#each cogs as angle (angle)}
                <polygon
                    stroke-width="3"
                    points="46,3 51,0 46,-3"
                    transform="rotate({angle})" />
            {/each}
            {#each mounts as angle (angle)}
                <polygon
                    stroke-width="6"
                    points="-7,-42 0,-35 7,-42"
                    transform="rotate({angle})" />
            {/each}
        </g>
        <path
            stroke="none"
            transform="scale(0.7) translate(-70,-64)"
            d="m30 98v-68h20l20 25 20-25h20v68h-20v-39l-20 25-20-25v39z" />
    </g>
</svg>
