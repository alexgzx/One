export default {
  id: "huawei-pangu",
  priority: 261,
  alias: "huawei-pangu",
  aliases: ["pangu"],
  display: {
    name: "华为云盘古",
    icon: "cloud",
    color: "#CF0A2C",
    textIcon: "华",
    website: "https://www.huaweicloud.com/product/pangu.html",
    notice: {
      apiKeyUrl: "https://console.huaweicloud.com/maas/#/model-studio/authmanage",
    },
  },
  category: "apikey",
  transport: {
    baseUrl: "https://api.modelarts-maas.com/openai/v1/chat/completions",
    validateUrl: "https://api.modelarts-maas.com/openai/v1/models",
  },
  models: [
    { id: "openpangu-2.1-pro", name: "openPangu 2.1 Pro" },
  ],
};
