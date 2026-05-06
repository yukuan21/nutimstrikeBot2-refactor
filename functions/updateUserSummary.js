const admin = require("firebase-admin");
const db = admin.firestore();

/**
 * 更新或建立使用者的訂單總結
 * @param {string} userId - 使用者 LINE ID
 * @param {string} displayName - 使用者顯示名稱
 * @param {string} productCode - 貨號
 * @param {number} quantity - 數量
 */

/* eslint-disable-next-line require-jsdoc */
async function updateUserSummary(userId, displayName, productCode, quantity) {
  const docRef = db.collection("userOrdersSummary").doc(userId);

  await db.runTransaction(async (t) => {
    const doc = await t.get(docRef);
    const existing = doc.exists ? doc.data() : {};
    const items = existing.items || {};
    items[productCode] = (Number(items[productCode]) || 0) + Number(quantity);


    const payload = {
      name: displayName,
      items,
    };

    if (doc.exists) {
      t.update(docRef, payload);
    } else {
      t.set(docRef, {
        userId,
        ...payload,
      });
    }
  });
}

module.exports = {updateUserSummary};
