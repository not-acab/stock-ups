const express = require("express");
const { hashPassword, verifyPassword, issueSession, requireAuth, revoke } = require("../security");
const router = express.Router();
const clean = value => typeof value === "string" ? value.trim() : "";
router.post("/", async (req, res) => {
    const { firstname, lastname, username, password } = req.body || {};
    const name = clean(username).toLowerCase();
    if (!clean(firstname) || !clean(lastname) || !name || !clean(password) || password.length > 1024)
        return res.status(400).json({ message: "All fields are required; password must be at most 1024 characters." });
    try {
        await req.db.collection("users").insertOne({ f_name: clean(firstname), l_name: clean(lastname), username: name, passwordHash: await hashPassword(password.trim()) });
        res.status(201).json({ message: "User created successfully. Please Login." });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: "User exists" });
        res.status(500).json({ message: "Server error" });
    }
});
router.post("/login", async (req, res) => {
    const { username, password } = req.body || {};
    if (!clean(username) || typeof password !== "string" || password.length > 1024)
        return res.status(400).json({ message: "Username and password are required!" });
    try {
        const users = req.db.collection("users");
        const user = await users.findOne({ username: clean(username).toLowerCase() });
        if (!user || !(user.passwordHash ? await verifyPassword(password.trim(), user.passwordHash) : typeof user.password === "string" && user.password === password.trim()))
            return res.status(401).json({ message: "Incorrect username or password!" });
        if (!user.passwordHash) await users.updateOne({ _id: user._id, password: user.password }, { $set: { passwordHash: await hashPassword(password.trim()) }, $unset: { password: "" } });
        res.json({ user: { _id: user._id, username: user.username, f_name: user.f_name, l_name: user.l_name, token: issueSession(user._id) }, message: "Login successful!" });
    } catch (error) { res.status(500).json({ message: "Server error" }); }
});
router.post("/logout", requireAuth, (req, res) => { revoke(req.sessionToken); res.json({ message: "Logged out" }); });
module.exports = router;
