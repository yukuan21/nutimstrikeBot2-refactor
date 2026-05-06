/* eslint-disable */

const admin = require("firebase-admin");

// 初始化 Firestore（必須在其他使用 Firestore 的模組載入前完成）
admin.initializeApp();

const functions = require("firebase-functions");
const line = require("@line/bot-sdk");
const config = require("./config");
const {handleFollow} = require("./handlers/followHandler");
const {handleMessage} = require("./handlers/messageHandler");

//const { updateUserSummary } = require("./updateUserSummary");
//const { updateProductSummary } = require("./updateProductSummary");

const client = new line.Client(config.line);

exports.lineBot2Webhook = functions.https.onRequest((req, res) => {
  console.log("接收到 LINE 的事件：", JSON.stringify(req.body, null, 2));

  Promise.all(req.body.events.map(async (event) => {
    // 加好友時的歡迎訊息
    if (event.type === "follow") {
      return handleFollow(event, client);
    }

    if (event.type === "message" && event.message.type === "text") {
      return handleMessage(event, client);
    }
  }))
    .then(() => res.status(200).end())
    .catch((err) => {
      console.error("處理訊息時發生錯誤：", err);
      res.status(500).end();
    });
});
