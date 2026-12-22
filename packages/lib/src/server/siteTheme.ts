// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { THEME_DEFAULT, type ThemeSettings } from '@idstead/domain/colorSchemes.ts';
import type { SiteSettingsRepository } from '@idstead/data';

export function siteTheme(repos: {
    site: Pick<SiteSettingsRepository, 'theme'>;
}): Promise<ThemeSettings> {
    return repos.site.theme().catch(() => THEME_DEFAULT);
}
