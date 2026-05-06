/* eslint-disable */
const admin = require("firebase-admin");
const db = admin.firestore();
const COLLECTIONS = require("../constants/collections");

async function getMember(userId) {
  return db.collection(COLLECTIONS.MEMBERS).doc(userId).get();
}

module.exports = { getMember };
