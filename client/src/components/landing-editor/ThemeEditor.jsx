import { Moon, Sun } from "lucide-react";
import { FONT_OPTIONS } from "@app/shared";
import Select from "../ui/Select.jsx";

const backgroundOptions = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

// Ready-made colors, so the organizer can pick in one click. The color picker is still there for any other color.
const colorPresets = ["#4f46e5", "#7c3aed", "#db2777", "#dc2626", "#ea580c", "#16a34a", "#0891b2", "#0f172a"];

// Edits the page look: main color, font and light/dark background (PDF M4).
// onThemeChange gets the whole new theme object.
function ThemeEditor({ theme, errors, onThemeChange }) {
  function handleChange(fieldName, newValue) {
    onThemeChange({ ...theme, [fieldName]: newValue });
  }

  return (
    <div className="grid gap-6 @xl:grid-cols-3">
      <div>
        <label htmlFor="theme-color" className="mb-1.5 block text-sm font-medium text-slate-700">
          Main color
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {colorPresets.map((presetColor) => {
            const isSelected = theme.primaryColor.toLowerCase() === presetColor;
            let ringClass = "ring-1 ring-slate-200";
            if (isSelected) {
              ringClass = "ring-2 ring-offset-2 ring-slate-900";
            }
            return (
              <button
                key={presetColor}
                type="button"
                aria-label={`Use color ${presetColor}`}
                onClick={() => handleChange("primaryColor", presetColor)}
                className={`h-7 w-7 rounded-full ${ringClass}`}
                style={{ backgroundColor: presetColor }}
              />
            );
          })}
        </div>
        {/* The browser's color picker always gives "#rrggbb", the format Zod expects. */}
        <div className="mt-3 flex items-center gap-2">
          <input
            id="theme-color"
            type="color"
            value={theme.primaryColor}
            onChange={(event) => handleChange("primaryColor", event.target.value)}
            className="h-9 w-12 cursor-pointer rounded-md border border-slate-300"
          />
          <span className="text-sm text-slate-600">{theme.primaryColor}</span>
        </div>
        {errors["theme.primaryColor"] && <p className="mt-1 text-sm text-red-600">{errors["theme.primaryColor"]}</p>}
      </div>

      <Select
        label="Font"
        id="theme-font"
        value={theme.fontFamily}
        onChange={(event) => handleChange("fontFamily", event.target.value)}
        error={errors["theme.fontFamily"]}
      >
        {FONT_OPTIONS.map((fontName) => (
          // Each option shows in its own font, so the organizer sees how it looks.
          <option key={fontName} value={fontName} style={{ fontFamily: fontName }}>
            {fontName}
          </option>
        ))}
      </Select>

      <fieldset>
        <legend className="mb-1.5 block text-sm font-medium text-slate-700">Background</legend>
        <div className="grid grid-cols-2 gap-2">
          {backgroundOptions.map((option) => {
            const isSelected = theme.background === option.value;
            const OptionIcon = option.icon;
            let boxClasses = "border-slate-200 bg-white text-slate-600 hover:border-slate-300";
            if (isSelected) {
              boxClasses = "border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500";
            }
            return (
              <label
                key={option.value}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${boxClasses}`}
              >
                <input
                  type="radio"
                  name="theme-background"
                  value={option.value}
                  checked={isSelected}
                  onChange={() => handleChange("background", option.value)}
                  className="sr-only"
                />
                <OptionIcon className="h-4 w-4" aria-hidden="true" />
                {option.label}
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

export default ThemeEditor;
