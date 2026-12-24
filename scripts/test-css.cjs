// Render components in node:test without a CSS bundler. Browser tests check the actual styles.
require.extensions[".css"] = (module) => {
  module.exports = Object.create(null);
};
