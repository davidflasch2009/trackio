const { withGradleProperties, withPodfile } = require("expo/config-plugins");

module.exports = (config) =>
  withGradleProperties(
    withPodfile(config, (podfile) => {
      if (!podfile.modResults.contents.includes("RNS_GAMMA_ENABLED"))
        podfile.modResults.contents = `ENV['RNS_GAMMA_ENABLED'] = '1'\n${podfile.modResults.contents}`;
      return podfile;
    }),
    (gradle) => {
      if (
        !gradle.modResults.some(
          (item) => item.type === "property" && item.key === "rnsGammaEnabled",
        )
      )
        gradle.modResults.push({ type: "property", key: "rnsGammaEnabled", value: "true" });
      return gradle;
    },
  );
