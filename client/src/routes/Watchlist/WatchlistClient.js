import { getWatchlist, addToWatchlist, removeFromWatchlist, getAvailableQuotes } from "../../api";
const id = user => { if (!user?._id) throw new Error("Please log in first."); return user._id; };
export const fetchWatchlistItems = user => getWatchlist(id(user));
export const addStockToWatchlist = (user, stock) => addToWatchlist(id(user), stock.symbol, stock.description);
export const removeStockFromWatchlist = (user, symbol) => removeFromWatchlist(id(user), symbol);
export const loadWatchlistWithQuotes = async user => {
    const items = await fetchWatchlistItems(user);
    const quotes = await getAvailableQuotes(items.map(item => item.symbol));
    return items.map(item => ({ ...item, price: quotes[item.symbol]?.price ?? null }));
};
