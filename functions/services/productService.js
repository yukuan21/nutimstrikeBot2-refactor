/* eslint-disable */
const admin = require("firebase-admin");
const db = admin.firestore();
const COLLECTIONS = require("../constants/collections");

async function getProductBySKU(sku) {
  const snap = await db.collection(COLLECTIONS.MERCHANDISE)
    .where("SKU", "==", sku)
    .limit(1)
    .get();
  if (snap.empty) return null;
  return snap.docs[0].data();
}

module.exports = { getProductBySKU };
