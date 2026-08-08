/**
 * Applies the stored theme before first paint.
 *
 * This has to be a blocking inline script: if the class were applied by React
 * after hydration, a user who chose light would get a flash of the dark default
 * on every navigation. The `theme-ready` class is added here too, so the colour
 * transition only kicks in *after* the initial paint — otherwise every page load
 * would visibly fade in.
 */
const SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem('nextplay-theme');
    if (stored === 'light' || stored === 'dark') {
      document.documentElement.setAttribute('data-theme', stored);
    }
  } catch (e) {}
  requestAnimationFrame(function () {
    document.documentElement.classList.add('theme-ready');
  });
})();
`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}

export const THEME_STORAGE_KEY = "nextplay-theme";
