import test from 'node:test'
import assert from 'node:assert/strict'
import { storedTheme, themeFromEvent, themeStorageKey } from '../src/utils/theme.ts'

test('theme preserves a saved site choice and migrates the previous order-panel choice', () => {
  const storage = values => ({getItem: key => values[key] ?? null})
  assert.equal(storedTheme(storage({[themeStorageKey]:'dark','bb-order-theme':'light'})), 'dark')
  assert.equal(storedTheme(storage({[themeStorageKey]:'light'})), 'light')
  assert.equal(storedTheme(storage({'bb-order-theme':'light'})), 'light')
  assert.equal(storedTheme(storage({[themeStorageKey]:'unknown'})), 'dark')
})

test('unavailable storage and invalid cross-tab values cannot break the page', () => {
  assert.equal(storedTheme(null), 'dark')
  assert.equal(storedTheme({getItem: () => {throw new Error('blocked')}}), 'dark')
  assert.equal(themeFromEvent('light'), 'light')
  assert.equal(themeFromEvent('dark'), 'dark')
  for (const value of [null, 'system', '', '<script>']) assert.equal(themeFromEvent(value), null)
})
