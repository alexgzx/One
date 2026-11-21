export default {
  id: "modelbest",
  priority: 260,
  alias: "modelbest",
  display: {
    name: "面壁智能",
    icon: "view_in_ar",
    color: "#0EA5E9",
    textIcon: "MB",
    website: "https://platform.modelbest.cn",
    notice: {
      apiKeyUrl: "https://platform.modelbest.cn/console/keys",
    },
  },
  category: "apikey",
  transport: {
    baseUrl: "https://api.modelbest.cn/v1/chat/completions",
    validateUrl: "https://api.modelbest.cn/v1/models",
  },
  models: [
    { id: "MiniCPM5-1B", name: "MiniCPM5 1B" },
    { id: "MiniCPM5-2B", name: "MiniCPM5 2B" },
  ],
};
