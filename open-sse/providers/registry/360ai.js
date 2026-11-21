export default {
  id: "360ai",
  priority: 262,
  alias: "360ai",
  aliases: ["360", "zhinao"],
  display: {
    name: "360 智脑",
    icon: "security",
    color: "#16A34A",
    textIcon: "360",
    website: "https://ai.360.com",
    notice: {
      apiKeyUrl: "https://ai.360.com/open/zh/platform/keys",
    },
  },
  category: "apikey",
  transport: {
    baseUrl: "https://api.360.cn/v1/chat/completions",
    validateUrl: "https://api.360.cn/v1/models",
  },
  models: [
    { id: "360gpt2-pro", name: "360GPT2 Pro" },
    { id: "360gpt-pro", name: "360GPT Pro" },
    { id: "360gpt-turbo", name: "360GPT Turbo" },
  ],
};
