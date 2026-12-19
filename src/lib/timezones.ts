export const DEFAULT_TIMEZONE = "Asia/Kolkata";

// Intl.supportedValuesOf() still lists some zones under old names only. Both names
// work everywhere; these are the ones people expect to find in a list.
const MODERN_NAMES: Record<string, string> = {
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "America/Godthab": "America/Nuuk",
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Atlantic/Faeroe": "Atlantic/Faroe",
  "Europe/Kiev": "Europe/Kyiv",
};

export const TIMEZONES: readonly string[] = [
  ...new Set(
    Intl.supportedValuesOf("timeZone").map(
      (zone) => MODERN_NAMES[zone] ?? zone,
    ),
  ),
].sort();
