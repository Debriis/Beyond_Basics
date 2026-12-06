export type Theme = 'dark' | 'light'
export const themeStorageKey = 'bb-theme'
export function storedTheme(storage: Pick<Storage, 'getItem'> | null): Theme {
  try {
    const saved = storage?.getItem(themeStorageKey)
    if (saved === 'light' || saved === 'dark') return saved
    return storage?.getItem('bb-order-theme') === 'light' ? 'light' : 'dark'
  } catch { return 'dark' }
}
export function themeFromEvent(value: string | null): Theme | null {
  return value === 'dark' || value === 'light' ? value : null
}
