const express = require("express");
const router = express.Router();
const { requireAuth } = require("../security");
router.use(requireAuth);
router.use((req, res, next) => {
    const requested = req.method === "POST" ? req.body?.userId : req.path.split("/")[1];
    if (requested !== req.userId) return res.status(403).json({ message: "Access denied" });
    next();
});

router.get("/:userId", async (req, res) => {
    try {
        const stocks = await req.db.collection("watchlist")
            .find({ userId: req.params.userId }).toArray();

        res.json({ data: stocks });
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/", async (req, res) => {
    const { symbol: rawSymbol, description } = req.body;
    const userId = req.userId;
    const symbol = typeof rawSymbol === "string" ? rawSymbol.trim().toUpperCase() : "";

    if (!/^[A-Z][A-Z0-9.\-]{0,9}$/.test(symbol)) {
        return res.status(400).json({ message: "Missing information" });
    }

    try {
        await req.db.collection("watchlist").updateOne(
            { userId, symbol },
            { $setOnInsert: {
                userId,
                symbol,
                description,
                dateAdded: new Date()
            }},
            { upsert: true }
        );

        res.json({ message: "Stock added to watchlist" });
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
});

router.delete("/:userId/:symbol", async (req, res) => {
    try {
        await req.db.collection("watchlist").deleteOne({
            userId: req.params.userId,
            symbol: req.params.symbol
        });

        res.json({ message: "Stock removed" });
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
