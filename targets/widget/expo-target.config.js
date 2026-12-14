/** @type {import('@bacons/apple-targets/config').ConfigFunction} */
module.exports = (config) => ({
  type: "widget",
  name: "VocabWidget",
  deploymentTarget: "17.0",
  entitlements: {
    "com.apple.security.application-groups": [
      "group.com.baro.vocablock",
    ],
  },
});