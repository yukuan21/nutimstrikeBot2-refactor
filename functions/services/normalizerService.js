/* eslint-disable */
const {OpenAI} = require("openai");
const config = require("../config");

const openai = new OpenAI({apiKey: config.openai.apiKey});

// GPT 顏色防呆：判斷用戶輸入的顏色是否和資料庫的顏色對應（如「黃色」→「黃」）
async function normalizeColor(productColor, availableColors) {
  const response = await openai.chat.completions.create({
    model: config.gpt.model,
    messages: [
      {
        role: "system",
        content: `在顏色欄位，使用者目前輸入了：\n${productColor}。\n\n資料庫中可用的顏色有：\n${availableColors}。\n\n判斷是否用戶輸入的顏色其實有存在資料庫中（合法輸入），只是用語上的差異。例如如果用戶輸入「黃色」，而資料庫中有「黃」，則你應該回傳資料庫中的正確顏色，也就是「黃」。\n\n如果用戶輸入的顏色在資料庫中不存在（不合法輸入），則回傳用戶原本傳送的顏色就好，不需要做任何改動。\n\n請記得嚴格判斷，例如當資料庫中同時存在「淺紅」與「深紅」，且用戶輸入「紅」時，你應該要判斷這是「不合法的輸入」，並且回傳用戶原本傳送的顏色就好。\n\n請回傳顏色名稱，並且不需要任何其他文字。`,
      }
    ],
  });
  return response.choices[0].message.content.trim();
}

async function formatOrderMessage(rawText) {
  const response = await openai.chat.completions.create({
    model: config.gpt.model,
    messages: [
      {
        role: "system",
        content: `請將以下文字格式化成\n\n貨號：\n顏色：\n尺寸：\n數量：\n\n這四行文字，沒有資料的欄位留空，四行之間記得換行\n${rawText}`,
      }
    ],
  });
  return response.choices[0].message.content;
}

module.exports = {normalizeColor, formatOrderMessage};
