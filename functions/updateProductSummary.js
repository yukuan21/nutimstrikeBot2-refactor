// updateProductOrdersSummary.js

const admin = require("firebase-admin");
const db = admin.firestore();

/**
 * 更新或建立商品的訂單總結
 * @param {string} productCode - 商品編號
 * @param {string} size - 商品尺寸
 * @param {number} quantity - 商品數量
 */

/* eslint-disable-next-line require-jsdoc */
async function updateProductSummary(productCode, color, size, quantity) {
  const collectionRef = db.collection("productOrdersSummary");
  const productOrderRef = collectionRef.doc(productCode);

  await db.runTransaction(async (t) => {
    const doc = await t.get(productOrderRef);
    const existing = doc.exists ? doc.data() : {};

    const colorKey = (color || "未指定").trim();
    const sizeKey = (size || "F").trim();

    const colors = existing.colors || {};
    colors[colorKey] = colors[colorKey] || {};
    const prev = Number((colors[colorKey][sizeKey] || 0));
    colors[colorKey][sizeKey] = prev + Number(quantity);


    // sizes[sizeKey] = Number((sizes[sizeKey] || 0)) + Number(quantity);

    const payload = {
      SKU: productCode,
      colors,
    };

    if (doc.exists) {
      t.update(productOrderRef, payload);
    } else {
      t.set(productOrderRef, payload);
    }
  });
}

module.exports = {updateProductSummary};
