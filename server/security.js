const crypto = require("node:crypto");
const { promisify } = require("node:util");
const scrypt = promisify(crypto.scrypt);
const sessions = new Map();
async function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const key = await scrypt(password, salt, 64);
    return salt + ":" + key.toString("hex");
}
async function verifyPassword(password, stored) {
    const [salt, hex] = stored.split(":");
    if (!salt || !/^[a-f0-9]{128}$/.test(hex || "")) return false;
    return crypto.timingSafeEqual(await scrypt(password, salt, 64), Buffer.from(hex, "hex"));
}
function issueSession(userId) {
    const now = Date.now();
    for (const [token, session] of sessions) if (session.expires <= now) sessions.delete(token);
    const token = crypto.randomBytes(32).toString("hex");
    sessions.set(token, { userId: String(userId), expires: now + 8 * 60 * 60 * 1000 });
    return token;
}
function requireAuth(req, res, next) {
    const token = (req.get("Authorization") || "").match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    const session = sessions.get(token);
    if (!session || session.expires <= Date.now()) {
        sessions.delete(token);
        return res.status(401).json({ message: "Please log in again." });
    }
    req.userId = session.userId;
    req.sessionToken = token;
    next();
}
module.exports = { hashPassword, verifyPassword, issueSession, requireAuth, revoke: token => sessions.delete(token) };
