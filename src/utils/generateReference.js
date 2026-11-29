const crypto = require("crypto");

function generateReference() {
  return `IC-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
}

module.exports = generateReference;
