import {existsSync} from "node:fs";
import {join} from "node:path";
import type { NextConfig } from "next";

// Packages normally sit in this folder. Fall back to the parent folder when they are shared.
const here=process.cwd();
const root=existsSync(join(here,"node_modules/next"))?here:join(here,"..");

const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
  turbopack: { root },
};

export default config;
