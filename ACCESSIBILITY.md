# Accessibility

Idstead aims to be usable by everyone, including people who use a keyboard only, screen readers, screen magnifiers, voice control or other assistive technology. This document states what we aim for, what we ask of contributors, and how to report a barrier.

## Goals

We aim to meet the [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/) at level AA. This is a goal, not a claim of conformance. Our priorities are:

- **Keyboard:** every action works with the keyboard alone, with a visible and logical focus order.
- **Screen readers:** content uses semantic HTML and landmarks; controls have accessible names, roles and states.
- **Readable content:** sufficient contrast, text that reflows at 400% zoom, and color never the only signal.
- **Motion:** animation respects `prefers-reduced-motion`.
- **Language:** each page declares its language, including translated pages.

Idstead has two interfaces. The public site (profile, blog, projects, resume, contact and legal pages) comes first, because anyone can reach it; the admin portal is used by the site owner and follows the same goals. Both include accessibility settings that follow the system `prefers-reduced-motion` and `prefers-contrast` preferences and can be overridden: reduce motion, high contrast, text size up to 150%, a stronger focus highlight and a dyslexia-friendly font. The public site and the admin portal start with a skip link to the main content.

## Contributor expectations

Changes that affect the user interface must:

- add no accessibility warnings from Biome's lint rules (`bun run lint`; CI runs Biome too, but these rules only warn, and there are no browser-based accessibility tests yet);
- be tried once with the keyboard alone;
- be spot-checked with a screen reader when they add or change interactive elements;
- follow the accessibility checklist in the pull request template.

Content changes use real headings in order, real lists, descriptive link text, text alternatives for images, and captions or transcripts for audio and video.

## Reporting a barrier

Open an issue with the [accessibility template](../../issues/new?template=accessibility.yml), or email [contact@fkp.my.id](mailto:contact@fkp.my.id) if you prefer not to use GitHub. Tell us what you were trying to do, where, what happened, and which browser and assistive technology you used. You never need to share personal or medical information.

### Severity

| Severity | Meaning |
|---|---|
| Critical | A task cannot be completed at all. |
| Serious | A task can be completed only with great difficulty. |
| Moderate | A task is frustrating but can be completed. |
| Minor | An inconvenience. |

### How we respond

Idstead is maintained by one person, so responses are best-effort. We aim to acknowledge a report within a week, to work on Critical and Serious barriers before other work, and to offer a workaround when we can. We ask the reporter to confirm a fix before closing the issue when possible.

## Supported environments

We aim to support the current versions of Firefox, Chrome, Edge and Safari on desktop, Safari on iOS and Chrome on Android, with common screen readers such as NVDA, JAWS, VoiceOver and TalkBack. We have not tested every combination, so please report any barrier you find.

## Known limitations

- **English only.** The public site and the admin portal are in English (`lang="en"`); there are no translated pages yet.
- **Charts and diagrams.** Charts in posts and on the admin dashboard show exact values only in a hover tooltip, and Mermaid diagrams have no text alternative unless the author adds `accTitle` and `accDescr`. Charts offer no data table yet.
- **Shared components.** Biome's accessibility rules still report warnings in some components, among them labels not tied to a control (`Checkbox`, `Dropdown`, `Input`), pointer-only interactions on non-interactive elements (`Dropdown`, `PillInput`, `Tooltip`) and ARIA roles where a native element would do. They are being fixed.

## Ownership

The maintainer, Farhan Kurnia Pratama, is responsible for accessibility triage and for keeping this document current. Suggestions for this document are welcome as an issue or pull request.
