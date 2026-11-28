/**
 * Marks English text that is DEFINED here but TRANSLATED where it's shown (`t(label)`), like
 * gettext's `N_()`. Returns the text unchanged. The i18n test collects every `msg("…")` and
 * `t("…")` and checks all three dictionaries have it.
 */
export const msg = (text: string) => text;
