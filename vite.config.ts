import { defineConfig } from "vite-plus";

const ignorePatterns = [
  "**/dist/**",
  "**/.expo/**",
  "packages/core/src/bls.json",
  "apps/mobile/android/**",
  "apps/mobile/ios/**",
];

export default defineConfig({
  staged: {
    "*": ["vp fmt --no-error-on-unmatched-pattern", "vp lint --no-error-on-unmatched-pattern"],
  },
  test: { include: ["{apps,packages}/*/src/**/*.test.{ts,tsx}"] },
  fmt: { ignorePatterns, sortPackageJson: {} },
  lint: {
    ignorePatterns,
    plugins: ["eslint", "oxc", "react", "unicorn", "typescript"],
    categories: { correctness: "error", suspicious: "warn", perf: "warn" },
    rules: {
      "typescript/no-explicit-any": "error",
      "react/react-in-jsx-scope": "off",
      "react/style-prop-object": "off",
      "unicorn/no-array-sort": "off",
      "unicorn/no-array-reverse": "off",
    },
    options: { typeAware: true, typeCheck: true },
  },
});
