// craco.config.js
const path = require("path");
require("dotenv").config();

// Check if we're in development/preview mode (not production build)
// Craco sets NODE_ENV=development for start, NODE_ENV=production for build
const isDevServer = process.env.NODE_ENV !== "production";

// Environment variable overrides
const config = {
  enableHealthCheck: process.env.ENABLE_HEALTH_CHECK === "true",
};

// Conditionally load health check modules only if enabled
let WebpackHealthPlugin;
let setupHealthEndpoints;
let healthPluginInstance;

if (config.enableHealthCheck) {
  WebpackHealthPlugin = require("./plugins/health-check/webpack-health-plugin");
  setupHealthEndpoints = require("./plugins/health-check/health-endpoints");
  healthPluginInstance = new WebpackHealthPlugin();
}

let webpackConfig = {
  eslint: {
    configure: {
      extends: ["plugin:react-hooks/recommended"],
      rules: {
        "react-hooks/rules-of-hooks": "error",
        "react-hooks/exhaustive-deps": "warn",
      },
    },
  },
  webpack: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
    configure: (webpackConfig) => {

      // Add ignored patterns to reduce watched directories
        webpackConfig.watchOptions = {
          ...webpackConfig.watchOptions,
          ignored: [
            '**/node_modules/**',
            '**/.git/**',
            '**/build/**',
            '**/dist/**',
            '**/coverage/**',
            '**/public/**',
        ],
      };

      // Add health check plugin to webpack if enabled
      if (config.enableHealthCheck && healthPluginInstance) {
        webpackConfig.plugins.push(healthPluginInstance);
      }
      return webpackConfig;
    },
  },
};

// webpack-dev-server v5 removed onBeforeSetupMiddleware/onAfterSetupMiddleware.
// CRA 5 still injects them which crashes schema validation — migrate to setupMiddlewares.
function migrateMiddlewareOptions(cfg) {
  const before = cfg.onBeforeSetupMiddleware;
  const after = cfg.onAfterSetupMiddleware;
  delete cfg.onBeforeSetupMiddleware;
  delete cfg.onAfterSetupMiddleware;
  if (!before && !after) return;
  const prevSetup = cfg.setupMiddlewares;
  cfg.setupMiddlewares = (middlewares, devServer) => {
    if (before) before(devServer);
    if (prevSetup) middlewares = prevSetup(middlewares, devServer);
    if (after) after(devServer);
    return middlewares;
  };
}

// v5: `https`/`http2` moved under `server`. Migrate if CRA injected them.
function migrateServerOption(cfg) {
  if (cfg.https === undefined) return;
  const httpsOpts = cfg.https;
  delete cfg.https;
  delete cfg.http2;
  cfg.server = httpsOpts
    ? { type: "https", options: typeof httpsOpts === "object" ? httpsOpts : undefined }
    : { type: "http" };
}

function applyHealthEndpoints(cfg) {
  if (!(config.enableHealthCheck && setupHealthEndpoints && healthPluginInstance)) return;
  const originalSetupMiddlewares = cfg.setupMiddlewares;
  cfg.setupMiddlewares = (middlewares, devServer) => {
    if (originalSetupMiddlewares) {
      middlewares = originalSetupMiddlewares(middlewares, devServer);
    }
    setupHealthEndpoints(devServer, healthPluginInstance);
    return middlewares;
  };
}

webpackConfig.devServer = (devServerConfig) => {
  migrateServerOption(devServerConfig);
  migrateMiddlewareOptions(devServerConfig);
  applyHealthEndpoints(devServerConfig);
  return devServerConfig;
};

// Wrap with visual edits (automatically adds babel plugin, dev server, and overlay in dev mode)
if (isDevServer) {
  try {
    const { withVisualEdits } = require("@emergentbase/visual-edits/craco");
    webpackConfig = withVisualEdits(webpackConfig);
  } catch (err) {
    const missingVisualEdits =
      err.code === 'MODULE_NOT_FOUND' && err.message.includes('@emergentbase/visual-edits/craco');
    if (!missingVisualEdits) {
      throw err;
    }
    // visual-edits not installed — silently disable visual editing.
  }
}

module.exports = webpackConfig;
