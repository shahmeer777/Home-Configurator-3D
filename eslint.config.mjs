import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";
import { defineConfig } from "eslint/config";
export default defineConfig([...next, ...typescript]);
