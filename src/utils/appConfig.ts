/** Parse cust_app_config Y/N (or boolean) flags from /config/app. */
export function parseYesNoConfig(value: unknown, defaultValue = true): boolean {
  if (value === true || value === 1 || value === '1') return true;
  if (value === false || value === 0 || value === '0') return false;
  if (typeof value === 'string') {
    const v = value.trim().toUpperCase();
    if (v === 'Y' || v === 'YES' || v === 'TRUE') return true;
    if (v === 'N' || v === 'NO' || v === 'FALSE') return false;
  }
  return defaultValue;
}
