export default {
  id: "agnes",
  priority: 255,
  alias: "agnes",
  display: {
    name: "Agnes AI",
    icon: "auto_awesome",
    color: "#7C3AED",
    textIcon: "AG",
    website: "https://agnes-ai.cn",
    notice: {
      apiKeyUrl: "https://platform.agnes-ai.cn",
    },
  },
  category: "apikey",
  transport: {
    baseUrl: "https://api.agnes-ai.cn/v1/chat/completions",
    validateUrl: "https://api.agnes-ai.cn/v1/models",
  },
  models: [
    { id: "agnes-3.0-flash", name: "Agnes 3.0 Flash" },
    { id: "agnes-2.5-flash", name: "Agnes 2.5 Flash" },
  ],
};
