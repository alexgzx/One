export default {
  id: "baichuan",
  priority: 257,
  alias: "baichuan",
  display: {
    name: "百川智能",
    icon: "menu_book",
    color: "#0F6BFF",
    textIcon: "百",
    website: "https://platform.baichuan-ai.com",
    notice: {
      apiKeyUrl: "https://platform.baichuan-ai.com/console/apikey",
    },
  },
  category: "apikey",
  transport: {
    baseUrl: "https://api.baichuan-ai.com/v1/chat/completions",
    validateUrl: "https://api.baichuan-ai.com/v1/models",
  },
  models: [
    { id: "Baichuan4-Turbo", name: "Baichuan 4 Turbo" },
    { id: "Baichuan4-Air", name: "Baichuan 4 Air" },
    { id: "Baichuan4", name: "Baichuan 4" },
  ],
};
