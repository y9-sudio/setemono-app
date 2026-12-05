// @ts-check
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";
import tseslint from "typescript-eslint";

const PURE_PACKAGE_MESSAGE =
  "packages/engine と packages/schema は純粋な TypeScript にする（CLAUDE.md ルール6）";
const DETERMINISM_MESSAGE =
  "シミュレーションは決定論にする。乱数は core/rng のシードつき擬似乱数だけを使う（CLAUDE.md ルール3）";

/** engine / schema で使ってはいけないグローバル（DOM・ブラウザAPI・Node.js・時刻・非決定的なAPI） */
const FORBIDDEN_GLOBALS = [
  "window",
  "document",
  "navigator",
  "location",
  "localStorage",
  "sessionStorage",
  "indexedDB",
  "fetch",
  "XMLHttpRequest",
  "performance",
  "crypto",
  "setTimeout",
  "setInterval",
  "requestAnimationFrame",
  "process",
  "Buffer",
  "global",
  "globalThis",
];

export default defineConfig(
  globalIgnores(["**/dist/**", "**/coverage/**", "**/node_modules/**", ".venv/**", "data/raw/**"]),

  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      // 先頭が _ の引数・変数は「意図して使わない」印として許す（P0 の枠だけの関数など）
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
    },
  },

  // 設定ファイルなどの JS は型情報なしで検査する
  {
    files: ["**/*.js"],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },

  // engine / schema：画面・実行環境から切り離し、決定論を守る
  {
    files: ["packages/engine/src/**/*.ts", "packages/schema/src/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "react",
                "react/*",
                "react-dom",
                "react-dom/*",
                "@react-three/*",
                "three",
                "maplibre-gl",
                "deck.gl",
                "@deck.gl/*",
                "@toki/web",
              ],
              message: PURE_PACKAGE_MESSAGE,
            },
            { group: ["node:*"], message: PURE_PACKAGE_MESSAGE },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        ...FORBIDDEN_GLOBALS.map((name) => ({ name, message: PURE_PACKAGE_MESSAGE })),
      ],
      "no-restricted-properties": [
        "error",
        { object: "Math", property: "random", message: DETERMINISM_MESSAGE },
        { object: "Date", property: "now", message: DETERMINISM_MESSAGE },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "NewExpression[callee.name='Date']",
          message: `${DETERMINISM_MESSAGE}（日付は ISO 文字列で扱う）`,
        },
      ],
    },
  },

  // 画面（React）
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
    languageOptions: { globals: globals.browser },
  },

  prettier,
);
