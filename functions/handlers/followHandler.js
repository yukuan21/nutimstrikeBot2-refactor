/* eslint-disable */

// 加好友時的歡迎訊息
async function handleFollow(event, client) {
  return client.replyMessage(event.replyToken, {
    type: "text",
    text: `請輸入您的資料註冊會員\n格式如下，請務必複製IG：及姓名：\n\nIG：xxx\n姓名：xxx`,
  });
}

module.exports = {handleFollow};
