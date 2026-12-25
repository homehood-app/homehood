// Applies the theme the person chose on this device. Without a choice, the CSS follows the
// device by itself. The rest of the theme code is in src/theme/theme.ts.
try {
  const theme = localStorage.getItem('homehood.theme')
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme
} catch {
  // The browser blocks storage: follow the device.
}
