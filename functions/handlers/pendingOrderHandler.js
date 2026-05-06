/* eslint-disable */
const {normalizeColor} = require("../services/normalizerService");
const {updatePendingOrder, deletePendingOrder, createOrder} = require("../services/orderService");

// 處理已暫存訂單的補填（顏色 / 尺寸）
async function handlePendingOrder(event, client, userId, userInput, pendingSnap) {
  const pendingData = pendingSnap.data();
  const availableColors = pendingData.availableColors || [];
  const availableSizes = pendingData.availableSizes || [];
  const colorOptions = availableColors.join("、");
  const sizeOptions = availableSizes.join("、");

  // 將用戶輸入轉大寫；若非英文或空白則進行 GPT 顏色防呆
  let replyText = userInput.trim().toUpperCase() || "";
  if (!/^[a-zA-Z\s]*$/.test(replyText)) {
    replyText = await normalizeColor(replyText, availableColors);
  }

  let fixedColor = pendingData.fixedColor === true;
  let fixedSize = pendingData.fixedSize === true;
  let color = pendingData.color || "";
  let size = pendingData.size || "";

  const updates = {};

  // 若尚未補好顏色，優先檢查顏色
  if (!fixedColor && availableColors.length > 0) {
    if (availableColors.includes(replyText) && !fixedSize) {
      updates.color = replyText;
      updates.fixedColor = true;
      color = replyText;
      fixedColor = true;
      if (availableSizes.length > 0) {
        await updatePendingOrder(userId, updates);
        return client.replyMessage(event.replyToken, {
          type: "text",
          text: `✅ 顏色已補充完成。\n您選擇的尺寸 ${size} 不存在。\n此商品僅有 ${sizeOptions} 的尺寸。\n請輸入您想要的尺寸，尺寸代號即可，如： ${availableSizes[0]}。`,
        });
      } else {
        await updatePendingOrder(userId, updates);
        fixedSize = true; // 沒有尺寸選項，直接標記為已補齊
      }
    } else if (availableColors.includes(replyText) && fixedSize) {
      updates.color = replyText;
      updates.fixedColor = true;
      color = replyText;
      fixedColor = true;
      await updatePendingOrder(userId, updates);
    } else {
      return client.replyMessage(event.replyToken, {
        type: "text",
        text: `您選擇的顏色 ${replyText} 不存在。\n此商品僅有 ${colorOptions} 可選。\n請輸入您想要的顏色，顏色名稱即可，如： ${availableColors[0]}。`,
      });
    }
  }

  // 若顏色已補對，尺寸還沒補，則檢查尺寸
  if (fixedColor && !fixedSize && availableSizes.length > 0) {
    if (availableSizes.includes(replyText)) {
      updates.size = replyText;
      updates.fixedSize = true;
      size = replyText;
      fixedSize = true;
      await updatePendingOrder(userId, updates);
    } else {
      return client.replyMessage(event.replyToken, {
        type: "text",
        text: `您選擇的尺寸 ${replyText} 不存在。\n此商品僅有 ${sizeOptions} 的尺寸。\n請輸入您想要的尺寸，尺寸代號即可，如： ${availableSizes[0]}。`,
      });
    }
  }

  // 最終檢查兩者都補齊才送單
  if (fixedColor && fixedSize) {
    await createOrder({
      userId,
      SKU: pendingData.SKU,
      color,
      size,
      quantity: pendingData.quantity,
      originalMessage: pendingData.originalMessage,
    });

    await deletePendingOrder(userId);

    return client.replyMessage(event.replyToken, {
      type: "text",
      text: `✅ 我們已收到您的訂單！\n商品：${pendingData.productName}\n貨號：${pendingData.SKU}\n顏色：${color}\n尺寸：${size}\n數量：${pendingData.quantity}\n總計：${pendingData.productPrice * pendingData.quantity} 元`,
    });
  }

  return; // 還有項目沒補好，不送單
}

module.exports = {handlePendingOrder};
