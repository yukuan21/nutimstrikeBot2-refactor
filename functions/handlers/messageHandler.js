/* eslint-disable */
const {handleUserRegistration} = require("./registrationHandler");
const {getMember} = require("../services/memberService");
const {getPendingOrder, deletePendingOrder, savePendingOrder, createOrder} = require("../services/orderService");
const {formatOrderMessage, normalizeColor} = require("../services/normalizerService");
const {getProductBySKU} = require("../services/productService");
const {handlePendingOrder} = require("./pendingOrderHandler");

async function handleMessage(event, client) {
  const userId = event.source.userId;
  const lineText = event.message.text;

  const memberDoc = await getMember(userId);

  // 檢查是否是會員註冊訊息
  if (!memberDoc.exists) {
    const handled = await handleUserRegistration(event, client);
    if (handled) return;
  }

  // 圖文選單 取消訂單
  if (lineText === "取消訂單") {
    const pendingSnap = await getPendingOrder(userId);
    if (pendingSnap.exists) {
      await deletePendingOrder(userId);
      return client.replyMessage(event.replyToken, {
        type: "text",
        text: "✅ 您的訂單已成功取消",
      });
    } else {
      return client.replyMessage(event.replyToken, {
        type: "text",
        text: "⚠️ 您目前沒有待處理的訂單",
      });
    }
  }

  // 圖文選單 查詢訂單 看這個功能要加嗎
  // if( lineText === "查詢訂單" || lineText === "查詢訂單狀態") {
  //   const userId = event.source.userId;
  //   const ordersSnap = await db.collection("orders").where("userId", "==", userId).get();

  //   if (ordersSnap.empty) {
  //     return client.replyMessage(event.replyToken, {
  //       type: "text",
  //       text: "⚠️ 您目前沒有任何訂單"
  //     });
  //   }

  //   let replyText = "您的訂單列表：\n";
  //   ordersSnap.forEach(doc => {
  //     const orderData = doc.data();
  //     replyText += `\n貨號：${orderData.SKU}\n顏色：${orderData.color || "無"}\n尺寸：${orderData.size || "無"}\n數量：${orderData.quantity}\n總計：${orderData.quantity * orderData.productPrice} 元\n`;
  //   });

  //   return client.replyMessage(event.replyToken, {
  //     type: "text",
  //     text: replyText
  //   });
  // }

  // 讀取一次 pendingOrder，後續共用此結果（避免重複查詢）
  const pendingSnap = await getPendingOrder(userId);

  // 若已在 pendingOrders，直接使用原始訊息；否則以 GPT 格式化
  let formattedText;
  if (!pendingSnap.exists) {
    formattedText = await formatOrderMessage(lineText);
    console.log("格式化後的訊息：\n", formattedText);
  } else {
    formattedText = lineText;
    console.log("此為pending orders，原始訊息：\n", formattedText);
  }

  // 判斷使用者是否在 pendingOrders 裡，處理補件邏輯
  if (pendingSnap.exists) {
    return handlePendingOrder(event, client, userId, formattedText, pendingSnap);
  }

  // 嘗試解析訊息，例如：
  // 貨號：AAA\n顏色：紅\n尺寸：XL\n數量：2
  const parsedOrder = {};
  formattedText.split("\n").forEach((line) => {
    const [key, value] = line.split(/[:：]/);
    if (key && value) {
      parsedOrder[key.trim()] = value.trim();
    }
  });

  const productCode = parsedOrder["貨號"];
  let productColor = parsedOrder["顏色"] || "";  // 預設空字串
  let productSize = parsedOrder["尺寸"] || "";    // 預設空字串
  let quantity = parsedOrder["數量"];
  // const productColor = parsedOrder["顏色"];
  // productSize = parsedOrder["尺寸"];
  //const quantity = parsedOrder["數量"];

  // 防呆處理尺寸：轉成半形大寫
  if (productSize) {
    productSize = productSize.toUpperCase();
    productSize = productSize.replace(/[Ａ-Ｚ]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 65248)); // 全形轉半形
  }

  if (!productCode || !quantity) {
    return client.replyMessage(event.replyToken, {
      type: "text",
      text: "請提供正確的『貨號』與『數量』才可下單喔 🙏\n格式：\n\n貨號：\n顏色：\n尺寸：\n數量：",
    });
  }

  // 檢查數量是否為純數字（半形阿拉伯數字）
  if (!/^\d+$/.test(quantity)) {
    return client.replyMessage(event.replyToken, {
      type: "text",
      text: "❗ 數量格式錯誤，請輸入半形數字（例如：1、2、3），不能包含中文數字或其他文字。",
    });
  }

  quantity = parseInt(quantity, 10);

  // if (!productCode || !productColor || !productSize || !quantity) {
  //   return client.replyMessage(event.replyToken, {
  //     type: "text",
  //     text: "👋 您已經是會員囉！\n可以直接照下列格式下單\n請務必複製貨號：顏色：尺寸：數量：\n\n貨號：\n顏色：\n尺寸：\n數量："
  //   });
  // }

  // 查詢商品
  const productData = await getProductBySKU(productCode);

  if (!productData) {
    return client.replyMessage(event.replyToken, {
      type: "text",
      text: `找不到商品編號為 ${productCode} 的商品，請確認是否輸入正確。`,
    });
  }

  const productName = productData.Name;
  const productPrice = productData.Price;

  // 檢查商品是否有顏色、尺寸選項
  const hasColor = productData.Color && Array.isArray(productData.Color) && productData.Color.length > 0;
  const hasSize = productData.Size && Array.isArray(productData.Size) && productData.Size.length > 0;

  // 取得商品可用的顏色、尺寸選項
  const availableColors = productData.Color.map((color) => color.trim().toUpperCase());
  const availableSizes = productData.Size.map((size) => size.trim().toUpperCase());

  // 如果用戶有輸入顏色，且商品有顏色選項，用 GPT 防呆，例如「黃色」→「黃」
  if (productColor.trim() !== "" && hasColor) {
    const originalColor = productColor;
    productColor = await normalizeColor(productColor, availableColors);
    console.log("用戶原本輸入的顏色：\n", originalColor, "\n\n套用防呆後的顏色：\n", productColor);
  }

  // 檢查顏色是否有誤
  // 用戶有輸入顏色
  if (productColor.trim() !== "") {
    // 如果商品沒有顏色選項，但用戶輸入了顏色
    if (!hasColor) {
      return client.replyMessage(event.replyToken, {
        type: "text",
        text: "❗ 顏色格式錯誤，此商品無顏色可選擇，顏色欄位請留空",
      });
    }
    // 如果商品有顏色選項，但用戶輸入了錯誤顏色
    else if (hasColor && !availableColors.includes(productColor.trim().toUpperCase())) {
      await savePendingOrder(userId, {
        SKU: productCode,
        //color: productColor,
        quantity,
        availableColors,
        availableSizes,
        productName,
        productPrice,
        originalMessage: formattedText,
        color: productColor,
        size: productSize,
        fixedColor: false,
        fixedSize: availableSizes.includes(productSize.toUpperCase()),
      });
      const colorOptions = availableColors.join("、");
      return client.replyMessage(event.replyToken, {
        type: "text",
        text: `您選擇的顏色 ${productColor} 不存在。此商品僅有 ${colorOptions} 可選。\n請輸入您想要的顏色，顏色名稱即可，如： ${availableColors[0]}。`,
      });
    }
  } else if (productColor.trim() === "" && hasColor) { // 如果商品有顏色選項，但用戶沒有提供顏色
    await savePendingOrder(userId, {
      SKU: productCode,
      quantity,
      availableColors,
      availableSizes,
      productName,
      productPrice,
      originalMessage: formattedText,
      color: productColor,
      size: productSize,
      fixedColor: false,
      fixedSize: availableSizes.includes(productSize.toUpperCase()),
    });
    const colorOptions = availableColors.join("、");
    return client.replyMessage(event.replyToken, {
      type: "text",
      text: `此商品需要選擇顏色。可選顏色有：${colorOptions}\n請輸入您想要的顏色，顏色名稱即可，如： ${availableColors[0]}。`,
    });
  }

  // 檢查尺寸是否有誤
  // 用戶有輸入尺寸
  if (productSize.trim() !== "") {
    // 如果商品沒有尺寸選項，但用戶輸入了尺寸
    if (!hasSize) {
      return client.replyMessage(event.replyToken, {
        type: "text",
        text: "❗ 尺寸格式錯誤，此商品無尺寸可選擇，尺寸欄位請留空",
      });
    }
    // 如果商品有尺寸選項，但用戶輸入了錯誤尺寸
    else if (hasSize && !availableSizes.includes(productSize.trim().toUpperCase())) {
      await savePendingOrder(userId, {
        SKU: productCode,
        //color: productColor,
        quantity,
        availableColors,
        availableSizes,
        productName,
        productPrice,
        originalMessage: formattedText,
        color: productColor,
        size: productSize,
        fixedColor: availableColors.includes(productColor.toUpperCase()),
        fixedSize: false,
      });
      const sizeOptions = availableSizes.join("、");
      return client.replyMessage(event.replyToken, {
        type: "text",
        text: `您選擇的尺寸 ${productSize} 不存在。此商品僅有 ${sizeOptions} 可選\n請輸入您想要的尺寸，尺寸代號即可，如： ${availableSizes[0]}。`,
      });
    }
  } else if (productSize.trim() === "" && hasSize) { // 如果商品有尺寸選項，但用戶沒有提供尺寸
    await savePendingOrder(userId, {
      SKU: productCode,
      quantity,
      availableColors,
      availableSizes,
      productName,
      productPrice,
      originalMessage: formattedText,
      color: productColor,
      size: productSize,
      fixedColor: availableColors.includes(productColor.toUpperCase()),
      fixedSize: false,
    });
    const sizeOptions = availableSizes.join("、");
    return client.replyMessage(event.replyToken, {
      type: "text",
      text: `此商品需要選擇尺寸。可選尺寸有：${sizeOptions}\n請輸入您想要的尺寸，尺寸代號即可，如： ${availableSizes[0]}。`,
    });
  }
  // 如果商品沒有尺寸選項，且用戶也沒提供尺寸，則直接繼續處理訂單

  // 存進 Firestore
  await createOrder({
    userId,
    //product: parsedOrder["訂購商品"] || "未提供",
    SKU: productCode,
    color: productColor,
    size: productSize,
    quantity: parseInt(quantity, 10), // 強制轉成 int
    isOrdered: false,
    isShipped: false,
    originalMessage: formattedText,
  });

  //await updateUserSummary(userId, displayName, productCode, quantity);
  //await updateProductSummary(productCode, productColor, productSize, quantity || 0);

  // 回覆用戶
  return client.replyMessage(event.replyToken, {
    type: "text",
    text: `我們已收到您的訂單！\n商品：${productName}\n顏色：${productColor || "無"}\n${hasSize ? `尺寸：${productSize || "無"}\n` : ""}數量：${quantity}\n總計：${productPrice * quantity}元`,
  }).catch((err) => {
    console.error("回覆訊息失敗：", err);
  });
}

module.exports = {handleMessage};
