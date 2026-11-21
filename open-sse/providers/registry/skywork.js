export default {
  id: "skywork",
  priority: 259,
  alias: "skywork",
  display: {
    name: "昆仑万维 SkyWork",
    icon: "public",
    color: "#5B21B6",
    textIcon: "SW",
    website: "https://www.apifree.ai",
    notice: {
      text: "天工模型通过昆仑万维旗下 APIFree 聚合平台提供 OpenAI 兼容接口。",
      apiKeyUrl: "https://www.apifree.ai/dashboard",
    },
  },
  category: "apikey",
  transport: {
    baseUrl: "https://api.apifree.ai/v1/chat/completions",
    validateUrl: "https://api.apifree.ai/v1/models",
  },
  models: [
    { id: "skywork-ai/skyclaw-v1", name: "SkyClaw v1" },
    { id: "skywork-ai/skyclaw-v1-lite", name: "SkyClaw v1 Lite" },
  ],
};
