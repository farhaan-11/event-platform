import { FONT_OPTIONS } from "@app/shared";

const backgroundOptions = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

// Edits the page look: main color, font and light/dark background (PDF M4).
// onThemeChange gets the whole new theme object.
function ThemeEditor({ theme, errors, onThemeChange }) {
  function handleChange(fieldName, newValue) {
    onThemeChange({ ...theme, [fieldName]: newValue });
  }

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div>
        <label htmlFor="theme-color" className="mb-1 block text-sm font-medium text-gray-700">
          Main color
        </label>
        {/* The browser's color picker always gives "#rrggbb", the format Zod expects. */}
        <div className="flex items-center gap-2">
          <input
            id="theme-color"
            type="color"
            value={theme.primaryColor}
            onChange={(event) => handleChange("primaryColor", event.target.value)}
            className="h-10 w-14 cursor-pointer rounded border border-gray-300"
          />
          <span className="text-sm text-gray-600">{theme.primaryColor}</span>
        </div>
        {errors["theme.primaryColor"] && (
          <p className="mt-1 text-sm text-red-600">{errors["theme.primaryColor"]}</p>
        )}
      </div>

      <div>
        <label htmlFor="theme-font" className="mb-1 block text-sm font-medium text-gray-700">
          Font
        </label>
        <select
          id="theme-font"
          value={theme.fontFamily}
          onChange={(event) => handleChange("fontFamily", event.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        >
          {FONT_OPTIONS.map((fontName) => (
            // Each option shows in its own font, so the organizer sees how it looks.
            <option key={fontName} value={fontName} style={{ fontFamily: fontName }}>
              {fontName}
            </option>
          ))}
        </select>
        {errors["theme.fontFamily"] && (
          <p className="mt-1 text-sm text-red-600">{errors["theme.fontFamily"]}</p>
        )}
      </div>

      <fieldset>
        <legend className="mb-1 block text-sm font-medium text-gray-700">Background</legend>
        <div className="flex gap-4 py-2">
          {backgroundOptions.map((option) => (
            <label key={option.value} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="theme-background"
                value={option.value}
                checked={theme.background === option.value}
                onChange={() => handleChange("background", option.value)}
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export default ThemeEditor;
