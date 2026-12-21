const fs = require("node:fs");
const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);
config.watchFolders = [monorepoRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(monorepoRoot, "node_modules"),
];
config.resolver.unstable_enablePackageExports = true;

const candidateEmptyModules = [
  path.resolve(monorepoRoot, "node_modules/metro-runtime/src/modules/empty-module.js"),
  path.resolve(
    monorepoRoot,
    "node_modules/@expo/metro/node_modules/metro-runtime/src/modules/empty-module.js",
  ),
  path.resolve(
    monorepoRoot,
    "node_modules/@expo/metro/node_modules/metro-runtime/src/modules/empty-module.js",
  ),
];
const resolvedEmptyModule = candidateEmptyModules.find((p) => fs.existsSync(p));
if (resolvedEmptyModule) {
  config.resolver.emptyModulePath = resolvedEmptyModule;
}

const existingBlockList = Array.isArray(config.resolver.blockList)
  ? config.resolver.blockList
  : config.resolver.blockList
    ? [config.resolver.blockList]
    : [];

config.resolver.blockList = [
  ...existingBlockList,
  /[\\/]apps[\\/]web[\\/]\.next([\\/].*)?$/,
  /[\\/]apps[\\/]web[\\/]\.open-next([\\/].*)?$/,
  /[\\/]apps[\\/]web[\\/]\.wrangler([\\/].*)?$/,
  /[\\/]\.turbo([\\/].*)?$/,
];

module.exports = config;
