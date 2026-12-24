const jwt = require("jsonwebtoken");

async function generateJWT(payload) {
  const token = jwt.sign(payload, process.env.JWT_SECRET_KEY, {
    expiresIn: "7d",
  });
  return token;
}

async function verifyJWT(token) {
  try {
    const data = jwt.verify(token, process.env.JWT_SECRET_KEY);
    return data;
  } catch (error) {
    return false;
  }
}

async function decodeJWT(token) {
  const decoded = jwt.decode(token);
  return decoded;
}

module.exports = { generateJWT, verifyJWT, decodeJWT };