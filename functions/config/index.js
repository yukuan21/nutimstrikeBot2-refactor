/* eslint-disable */
const config = {
  line: {
    channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
    channelSecret: process.env.LINE_CHANNEL_SECRET,
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
  },
  gpt: {
    model: process.env.GPT_MODEL || "gpt-4o-mini-2024-07-18",
  },
};

module.exports = config;
