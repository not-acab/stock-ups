require("dotenv").config();


const { MongoClient } = require("mongodb");
const express = require("express");
const cors = require("cors");

const usersRouter = require("./routes/users");
const watchlistRouter = require("./routes/watchlist");
const finnhubRouter = require("./routes/finnhub");

const app = express();

app.use(express.json());
app.use(cors());


/* Health Check Request */
app.get("/", (req, res) => {
    res.json({
        message: "Server is running"
    });
});

/* Market data doesn't need the database, so mount it up front */
app.use("/api/finnhub", finnhubRouter);

/* Start Server */
const connectDatabase = async() => {
    /* Connect to db */
    const client = new MongoClient(process.env.MONGO_URI);
    try {
        await client.connect();
        console.log("Connected to MongoDB");

    } catch (error) {
        console.error("Could not connect to MongoDB");
        console.error(error);
        process.exit(1)
    }

    /* Access db */
    const db = client.db(process.env.MONGO_DB || "stockups_test");
    try {
        await db.collection("users").createIndex({ username: 1 }, { unique: true });
    } catch (error) {
        console.error("Cannot enforce unique usernames; check existing duplicates before starting.", error.message);
        await client.close();
        process.exit(1);
    }

    /* Inject db into routes */
    app.use((req, res, next) => {
        req.db = db;
        next();
    });

    /* Connect to the routers */
    app.use("/api/users", usersRouter);
    app.use("/api/watchlist", watchlistRouter);

    /* Only listen after a succesful connection */
    app.listen(9000, () => {
        console.log("Server running on port 9000");
    });
}

connectDatabase();