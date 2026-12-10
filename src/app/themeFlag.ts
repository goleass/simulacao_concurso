/**
 * AD-007: the dark theme is disabled until its contrast bugs are reviewed.
 * While false, the app always renders light: the `dark` class is never applied
 * (stored theme and OS preference are ignored) and Settings hides the theme control.
 * The `theme` setting and backups are untouched. To re-enable, set this to true.
 * Tests that exercise dark/system behaviour mock this module with `true`.
 */
export const DARK_THEME_ENABLED = false
