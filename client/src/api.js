/* Where the Express server lives. Override with VITE_API_URL in client/.env */
const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:9000";

/* Shared fetch wrapper: JSON in, JSON out, readable errors */
const request = async (path, options = {}) => {
    let response;
    try {
        response = await fetch(`${API_BASE}${path}`, {
            ...options,
            headers: { "Content-Type": "application/json", ...options.headers,
                ...((path.startsWith("/api/watchlist") || path === "/api/users/logout") && sessionStorage.getItem("stockup-user") ? { Authorization: `Bearer ${JSON.parse(sessionStorage.getItem("stockup-user"))?.token || ""}` } : {}) }
        });
    } catch {
        throw new Error("Can't reach the StockUp server. Check your connection and try again.");
    }

    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = new Error(body.message ?? `Request failed (${response.status})`);
        error.status = response.status;
        throw error;
    }
    return body;
};

/* Latest quote for each ticker symbol */
export const getQuotes = async (symbols) =>
    (await request(`/api/finnhub/quotes?symbols=${symbols.join(",")}`)).data;

/* Symbols matching a company name or ticker */
export const searchSymbols = async (query) =>
    (await request(`/api/finnhub/search?q=${encodeURIComponent(query)}`)).data;

/* Returns the (non-privileged) user on success */
export const login = async (username, password) =>
    (await request("/api/users/login", {
        method: "POST",
        body: JSON.stringify({ username, password })
    })).user;

/* Resolves with the server's confirmation message */
export const signup = async ({ firstname, lastname, username, password }) =>
    (await request("/api/users", {
        method: "POST",
        body: JSON.stringify({ firstname, lastname, username, password })
    })).message;

export const getWatchlist = async (userId) =>
    (await request(`/api/watchlist/${encodeURIComponent(userId)}`)).data;

export const addToWatchlist = async (userId, symbol, description) =>
    await request("/api/watchlist", {
        method: "POST",
        body: JSON.stringify({ userId, symbol, description })
    });

export const removeFromWatchlist = async (userId, symbol) =>
    await request(`/api/watchlist/${encodeURIComponent(userId)}/${encodeURIComponent(symbol)}`, {
        method: "DELETE"
    });

export const logout = () => request("/api/users/logout", { method: "POST" });
export const getAvailableQuotes = async (symbols) => {
    const valid = [...new Set(symbols.filter(s => /^[A-Z][A-Z0-9.\-]{0,9}$/.test(s)))];
    const batches = [];
    for (let i = 0; i < valid.length; i += 10) batches.push(valid.slice(i, i + 10));
    const results = await Promise.allSettled(batches.map(getQuotes));
    return Object.fromEntries(results.flatMap(r => r.status === "fulfilled" ? r.value : []).map(q => [q.symbol, q]));
};
export const formatQuote = quote => Number.isFinite(quote?.price) ? `Latest available: $${quote.price.toFixed(2)}` : "Price unavailable";
