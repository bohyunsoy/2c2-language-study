import { fileURLToPath } from "node:url";
const config = {
  output: process.env.VERCEL || process.env.MATERIAL_PLANNER_SERVER ? undefined : "export",
  turbopack: { root: fileURLToPath(new URL("..", import.meta.url)) },
};
export default config;
