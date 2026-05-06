const admin = require("firebase-admin");
const db = admin.firestore();
const COLLECTIONS = require("../constants/collections");

/* eslint-disable-next-line require-jsdoc */
async function handleUserRegistration(event, client) {
  try {
    const messageText = event.message.text;
    const userId = event.source.userId;

    if (/IG[:：]/.test(messageText) && /姓名[:：]/.test(messageText)) {
      const igMatch = messageText.match(/IG[:：](.+?)(\s|$)/);
      const nameMatch = messageText.match(/姓名[:：](.+?)(\s|$)/);

      if (igMatch && nameMatch) {
        const igAccount = igMatch[1].trim();
        const userName = nameMatch[1].trim();

        await db.collection(COLLECTIONS.MEMBERS).doc(userId).set({
          "userID": userId,
          "igAccount": igAccount,
          "Name": userName,
        });

        await client.replyMessage(event.replyToken, {
          type: "text",
          text: `✅ 已完成會員註冊！\n請照以下格式下單
請務必複製貨號：顏色：尺寸：數量：\n\n貨號：\n顏色：\n尺寸：\n數量：`,
        });

        return true;
      }
    }

    await client.replyMessage(event.replyToken, {
      type: "text",
      text: `👋 歡迎光臨！\n請先提供您的會員資料\n格式如下，請務必複製IG：及姓名：\n\nIG：xxx\n姓名：xxx`,
    });

    return true;
  } catch (error) {
    console.error("handleUserRegistration 錯誤", error);
    await client.replyMessage(event.replyToken, {
      type: "text",
      text: "❗️處理會員資料時出錯了，請稍後再試一次喔～",
    });
    return true;
  }
}

module.exports = {handleUserRegistration};
