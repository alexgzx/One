export default {
  id: "yi",
  priority: 258,
  alias: "yi",
  display: {
    name: "零一万物",
    icon: "looks_one",
    color: "#003425",
    textIcon: "01",
    website: "https://platform.lingyiwanwu.com",
    notice: {
      apiKeyUrl: "https://platform.lingyiwanwu.com/apikeys",
    },
  },
  category: "apikey",
  transport: {
    baseUrl: "https://api.lingyiwanwu.com/v1/chat/completions",
    validateUrl: "https://api.lingyiwanwu.com/v1/models",
  },
  models: [
    { id: "yi-lightning", name: "Yi Lightning" },
    { id: "yi-vision-v2", name: "Yi Vision v2" },
  ],
};
