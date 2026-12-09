# Styleguide

How Trackio looks and why. Colors, type and accents live in `@trackio/core/theme`; this file holds the rules the code cannot show. Follow Apple's Human Interface Guidelines where this file is silent.

## Two layers

Every screen has 2 layers:

- **Content:** the day, lists, forms, charts. Sits on `bg`, uses `surface` for fields and quiet buttons, `line` for dividers. Never glass.
- **Controls that float:** toolbars, sheet surfaces, back and close buttons, the one primary action of a screen. They hover over content, which scrolls underneath. On iOS 26 and later they are Liquid Glass; elsewhere they fall back to a solid `surface` (or `bg` for sheets) with the same shape and position.

When in doubt, it is content. Glass on glass only for a control inside a glass sheet (the close button).

## Mobile components

All in `apps/mobile/App.tsx`. Use them instead of styling glass by hand.

| Component   | Use                                                                                                                                                                                                                                                                                                                                      |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Glass`     | The material. `GlassView` when `liquid`, otherwise a `View` with `solid` (default `surface`) or `tintColor`. Pass `c` for the scheme.                                                                                                                                                                                                    |
| `GlassTap`  | Every floating button: a pressable glass shape with an optional `tint`. `Round`, `Prominent` and `Plus` are built on it.                                                                                                                                                                                                                 |
| `Round`     | 44 pt glass circle with one icon: close, back, a single floating tool.                                                                                                                                                                                                                                                                   |
| `Prominent` | Accent-tinted glass capsule, white label: the one primary action that floats at the bottom of a screen. At most one per screen.                                                                                                                                                                                                          |
| `Sheet`     | The system sheet (`FormSheet`), as tall as its content: system grabber and drag to close, close (or back) left, centred title. It never scrolls; content taller than the screen opens as a page instead. Lists in it sit in `surface` cards with radius 16. With `full`: full screen, glass back button, large title, optional `action`. |
| `EdgeFade`  | Fades content out under the status bar wherever content scrolls under it.                                                                                                                                                                                                                                                                |
| `Tap`       | Pressable content: dims to 0.55 when pressed. Never wrap glass in `Tap`. `Button` and `Chip` are built on it.                                                                                                                                                                                                                            |

Press feedback on glass is `isInteractive` alone: the system glass swells and lights up under the finger. `squeeze` (scale 0.94) only shrinks the solid fallback. Never opacity: a glass view with opacity below 1 loses its effect.

The tab bar on iOS is the system one (`Tabs` from `react-native-screens`, SF Symbols, `accent` as tint), never drawn by hand: only the system bar has the glass lens that follows the finger across the tabs. Each tab reads its insets from its own `SafeAreaProvider`, so the bottom inset includes the bar. Android keeps the drawn bar.

## Layout

- Floating controls: 8 pt from the safe area, 16 pt from the side. Content below them starts at `insets.top + 68` and ends at `insets.bottom + 96` when a bottom action floats.
- Group related tools in one capsule, not a row of separate circles.
- Destructive actions on a form sit above its save button, as wide as it.
- Touch targets are at least 44 × 44 pt.
- Radii nest: an inner radius is the outer radius minus the padding between them. Sheet 40, capsules and circles full round, fields 12.
- Spacing on a 4 pt grid: 4, 8, 12, 16, 24, 32.

## Color and type

- Text and icons on glass use `ink`; `dim` only for secondary text on content.
- `accent` is the user's color: the selected state, progress, the prominent action. Text on `accent` is white.
- Nutrient colors (`colors.protein`, …) only for their nutrient. `colors.danger` only for over-limit and destructive actions.
- Type sizes come from `type` (15 pt × 1.25ⁿ). Headings 600, the day and big numbers 700 with negative tracking.

## Motion

Motion answers an action: sheets slide, layout changes ease (`animateLayout`), rings fill over 500 ms. Nothing moves on its own.

## Accessibility

- Every icon-only control has an `accessibilityLabel` from `@trackio/core/i18n`.
- Reduce Transparency and Increase Contrast are handled by the native glass; do not draw your own blur or fake glass with semi-transparent colors.
- Check both themes: `GlassView` gets `colorScheme` from the app setting, not the system.

## Platforms

- **iOS 26+:** Liquid Glass via `expo-glass-effect`.
- **Android, older iOS:** same layout, solid fallback.
- **Web:** keeps its own Tailwind look; the two-layer rule still applies (floating controls over scrolling content), without glass.
