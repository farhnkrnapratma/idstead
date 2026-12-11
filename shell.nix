# SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
#
# SPDX-License-Identifier: AGPL-3.0-only

(builtins.getFlake (toString ./.)).devShells.${builtins.currentSystem}.default
