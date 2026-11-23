import ts from "typescript-eslint";
export default ts.config(
  { ignores: ["dist/**", "results/**", "evidence/**", "node_modules/**"] },
  ...ts.configs.recommended,
  {
    files: ["src/{domain,application}/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "react",
            "react-dom",
            "react-redux",
            "@reduxjs/*",
            "**/presentation/**",
            "**/infrastructure/**",
          ],
        },
      ],
    },
  },
);
