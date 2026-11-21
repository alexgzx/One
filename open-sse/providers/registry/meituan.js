export default {
  id: "meituan",
  priority: 256,
  alias: "meituan",
  display: {
    name: "美团 LongCat",
    icon: "pets",
    color: "#FFC300",
    textIcon: "LC",
    website: "https://longcat.chat",
    notice: {
      apiKeyUrl: "https://longcat.chat/platform/api_keys",
    },
  },
  category: "apikey",
  transport: {
    baseUrl: "https://api.longcat.chat/openai/v1/chat/completions",
    validateUrl: "https://api.longcat.chat/openai/v1/models",
  },
  models: [
    { id: "LongCat-2.5", name: "LongCat 2.5" },
    { id: "LongCat-2.0", name: "LongCat 2.0" },
  ],
};
