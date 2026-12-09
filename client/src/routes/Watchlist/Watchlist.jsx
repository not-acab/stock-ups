import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { getWatchlist, removeFromWatchlist, getAvailableQuotes, formatQuote } from "../../api";

const Watchlist = () => {
    const { user } = useOutletContext();
    const userId = user?._id;
    const [stocks, setStocks] = useState([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!userId) return;

        let cancelled = false;
        setLoading(true);
        setError("");

        getWatchlist(userId)
            .then((data) => {
                if (!cancelled) setStocks(data);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => { cancelled = true; };
    }, [userId]);

    const handleRemove = async (symbol) => {
        try {
            await removeFromWatchlist(userId, symbol);
            setStocks((previous) =>
                previous.filter((stock) => stock.symbol !== symbol)
            );
            setError("");
        } catch (err) {
            setError(err.message);
        }
    };

    const [quotes, setQuotes] = useState({});
    useEffect(() => {
        let cancelled = false;
        setQuotes({});
        getAvailableQuotes(stocks.map(item => item.symbol)).then(data => { if (!cancelled) setQuotes(data); });
        return () => { cancelled = true; };
    }, [stocks]);

    return (
        <main className="container page">
            <h1>Your watchlist</h1>

            {!user ? (
                <>
                    <p className="page-lede">
                        Log in to see the stocks you follow.
                    </p>
                    <Link to="/login" className="btn btn-primary">
                        Log in
                    </Link>
                </>
            ) : (
                <>
                    <p className="page-lede">
                        View and manage your saved stocks.
                    </p>

                    {error && <p role="alert">{error}</p>}
                    {loading && <p>Loading watchlist...</p>}

                    {!loading && !error && stocks.length === 0 && (
                        <p>
                            Nothing here yet.{" "}
                            <Link to="/browse">Browse stocks</Link>
                        </p>
                    )}

                    <div style={{ display: "grid", gap: 12, marginTop: 24 }}>
                        {stocks.map((stock) => (
                            <div key={stock.symbol}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    gap: 16,
                                    padding: 16,
                                    border: "1px solid #666",
                                    borderRadius: 8
                                }}>
                                <div>
                                    <strong>{stock.symbol}</strong>
                                    <p>{stock.description}</p>
                                    <span>{formatQuote(quotes[stock.symbol])}</span>
                                </div>

                                <button
                                    className="btn btn-ghost"
                                    onClick={() => handleRemove(stock.symbol)}
                                >
                                    Remove
                                </button>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </main>
    );
};

export default Watchlist;