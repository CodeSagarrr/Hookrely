// Blocks styling that is not in the design system.
// Use in eslint.config.mjs:
//
//   import { uiRules } from "./eslint.ui-rules.mjs";
//   export default [ ...yourExistingConfig, uiRules ];

const PALETTE =
  "(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)";

// Applies to string literals and template literals (className="...", cn("...")).
function banString(regex, message) {
  return [
    { selector: `Literal[value=/${regex}/]`, message },
    { selector: `TemplateElement[value.raw=/${regex}/]`, message },
  ];
}

export const uiRules = {
  files: ["src/app/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}"],
  // shadcn primitives are generated; they are fixed by hand once, then linted like the rest.
  rules: {
    "no-restricted-syntax": [
      "error",
      {
        selector: "JSXAttribute[name.name='style']",
        message: "No inline styles. Use tokens and Tailwind classes (see docs/UI_RULES.md).",
      },
      {
        selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
        message: "Never render HTML. Show payloads and errors as plain text.",
      },
      ...banString(
        "#[0-9a-fA-F]{3,8}\\b",
        "No hex colors. Use a color token from docs/DESIGN_SYSTEM.md.",
      ),
      ...banString(
        "\\b(rgb|rgba|hsl|hsla|oklch)\\(",
        "No color functions. Use a color token from docs/DESIGN_SYSTEM.md.",
      ),
      ...banString(
        `\\b(bg|text|border|ring|fill|stroke|from|via|to|divide|outline|shadow)-${PALETTE}-[0-9]`,
        "Raw palette classes do not exist. Use tokens like bg-card or text-muted-foreground.",
      ),
      ...banString(
        "\\b(bg|text|border|ring|fill|stroke)-(white|black)\\b",
        "Use bg-card / text-foreground / text-primary-foreground instead of white/black.",
      ),
      ...banString(
        "-\\[",
        "No arbitrary Tailwind values (w-[413px], bg-[#fff]). Use the scale in docs/DESIGN_SYSTEM.md.",
      ),
      ...banString(
        "\\b(bg-gradient|bg-linear|bg-radial|bg-conic)",
        "No gradients.",
      ),
    ],
  },
};
