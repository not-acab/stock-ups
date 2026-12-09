import { useEffect, useState } from "react";
import { useSearchParams, useOutletContext } from "react-router";
import { searchSymbols, addToWatchlist, getAvailableQuotes, formatQuote } from "../../api";
import SearchBar from "../../components/search/SearchBar";
import "./Browse.css";

const IDLE = { status: "idle", results: [], error: "" };

const Browse = () => {
    const { user } = useOutletContext();
    const [message, setMessage] = useState("");

    const handleAdd = async (stock) => {
        if (!user) {
            setMessage("Please log in first.");
            return;
        }

        try {
            await addToWatchlist(user._id, stock.symbol, stock.description);
            setMessage(stock.symbol + " added to watchlist.");
        } catch (error) {
            setMessage(error.message);
        }
    };

    const [params] = useSearchParams();
    const query = params.get("q")?.trim() ?? "";
    const [state, setState] = useState(IDLE);

    useEffect(() => {
        if (!query) return;
        let cancelled = false;

        setState({ status: "loading", results: [], error: "" });
        searchSymbols(query)
            .then((results) => {
                if (!cancelled) setState({ status: "done", results, error: "" });
            })
            .catch((error) => {
                if (!cancelled) setState({ status: "error", results: [], error: error.message });
            });

        return () => {
            cancelled = true;
        };
    }, [query]);

    /* An empty query always shows the idle page, whatever was searched before */
    const { status, results, error } = query ? state : IDLE;

    const [quotes, setQuotes] = useState({});
    useEffect(() => {
        let cancelled = false;
        setQuotes({});
        getAvailableQuotes(results.map(item => item.symbol)).then(data => { if (!cancelled) setQuotes(data); });
        return () => { cancelled = true; };
    }, [results]);

    return (
        <main className="container page">
            <h1>Browse stocks</h1>
            {message && <p role="status">{message}</p>}
            <p className="page-lede">Search by company name or ticker symbol.</p>

            <div className="browse-search">
                <SearchBar key={query} initialValue={query} />
            </div>

            {status === "loading" && <p className="browse-note" role="status">Searching...</p>}
            {status === "error" && <p className="form-error browse-note" role="alert">{error}</p>}
            {status === "done" && results.length === 0 && (
                <p className="browse-note">No stocks found for &ldquo;{query}&rdquo;. Try a different name or ticker.</p>
            )}

            {status === "done" && results.length > 0 && (
                <ul className="results" aria-label={`Results for ${query}`}>
                    {results.map((match) => (
                        <li className="result" key={`${match.symbol}-${match.type}`}>
                            <span className="result-symbol">{match.symbol}</span>
                            <span className="result-name">{match.description}</span>
                            <span className="result-type">{match.type}</span>
                                    <span>{formatQuote(quotes[match.symbol])}</span>
                            <button
                                className="btn btn-primary btn-sm"
                                onClick={() => handleAdd(match)}
                            >
                                Add to Watchlist
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </main>
    );
};

export default Browse;
