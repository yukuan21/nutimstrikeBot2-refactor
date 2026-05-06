/* eslint-disable */
const admin = require("firebase-admin");
const db = admin.firestore();
const COLLECTIONS = require("../constants/collections");

async function getPendingOrder(userId) {
  return db.collection(COLLECTIONS.PENDING_ORDERS).doc(userId).get();
}

// userId 與 timestamp 由此函式自動填入，caller 只需提供業務資料
async function savePendingOrder(userId, data) {
  return db.collection(COLLECTIONS.PENDING_ORDERS).doc(userId).set({
    userId,
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
    ...data,
  });
}

async function updatePendingOrder(userId, updates) {
  return db.collection(COLLECTIONS.PENDING_ORDERS).doc(userId).update(updates);
}

async function deletePendingOrder(userId) {
  return db.collection(COLLECTIONS.PENDING_ORDERS).doc(userId).delete();
}

// timestamp 由此函式自動填入，caller 提供所有其他欄位
async function createOrder(data) {
  return db.collection(COLLECTIONS.ORDERS).add({
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
    ...data,
  });
}

module.exports = {
  getPendingOrder,
  savePendingOrder,
  updatePendingOrder,
  deletePendingOrder,
  createOrder,
};
