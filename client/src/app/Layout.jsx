import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router";
import Icon from "../components/Icon";
import Ticker from "../components/ticker/Ticker";
import finnhubLogo from "../assets/finnhub.png";
import mongoLogo from "../assets/mongodb.svg";
import reactLogo from "../assets/react.svg";
import homeIcon from "../assets/home.svg";
import browseIcon from "../assets/browse.svg";
import marketlineIcon from "../assets/marketline.svg";
import profileIcon from "../assets/profile.svg";
import "./Layout.css";
import { logout } from "../api";

/* Remember the user login across page refreshes */
const STORAGE_KEY = "stockup-user";

const readStoredUser = () => {
    try {
        const user = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
        return user?.token ? user : null;
    } catch {
        return null;
    }
};

const Layout = () => {
    const navigate = useNavigate();

    /* Login state: the user object returned by the server, or null */
    const [user, setUser] = useState(readStoredUser);

    /* Sets the logged-in user */
    const handleLogin = (loggedInUser) => {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(loggedInUser));
        setUser(loggedInUser);
    };

    /* Logs out the user and navigates to the home page */
    const handleLogout = () => {
        logout().catch(() => {});
        sessionStorage.removeItem(STORAGE_KEY);
        setUser(null);
        setMenuOpen(false);
        navigate("/");
    };

    /* User dropdown menu: open state, plus closing on outside click or Escape */
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        if (!menuOpen) return;
        const onClick = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
        };
        const onKey = (e) => {
            if (e.key === "Escape") setMenuOpen(false);
        };
        document.addEventListener("mousedown", onClick);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onClick);
            document.removeEventListener("keydown", onKey);
        };
    }, [menuOpen]);

    /* JSX */
    return (
        <div className="app">
            <Ticker />

            <nav className="nav">
                <div className="container nav-inner">
                    <ul className="nav-links">
                        <li><NavLink to="/" end><Icon src={homeIcon} />Home</NavLink></li>
                        <li><NavLink to="/browse"><Icon src={browseIcon} />Browse</NavLink></li>
                        <li><NavLink to="/watchlist"><Icon src={marketlineIcon} />Watchlist</NavLink></li>
                    </ul>

                    {user ? (
                        <div className="nav-user" ref={menuRef}>
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm nav-name"
                                aria-haspopup="menu"
                                aria-expanded={menuOpen}
                                onClick={() => setMenuOpen((open) => !open)}
                            >
                                <span className="nav-name-text">{user.f_name}</span>
                                <span className="nav-caret" />
                            </button>
                            {menuOpen && (
                                <ul className="nav-menu" role="menu">
                                    <li role="none">
                                        <button
                                            type="button"
                                            role="menuitem"
                                            className="nav-menu-item nav-menu-logout"
                                            onClick={handleLogout}
                                        >
                                            Log Out
                                        </button>
                                    </li>
                                </ul>
                            )}
                        </div>
                    ) : (
                        <Link to="/login" className="btn btn-primary btn-sm nav-login">
                            <Icon src={profileIcon} />
                            Log in
                        </Link>
                    )}
                </div>
            </nav>

            <div className="app-body">
                <Outlet context={{ user, onLogin: handleLogin }} />
            </div>

            <footer className="footer">
                <div className="container footer-inner">
                    <img src={finnhubLogo} alt="" className="footer-logo" />
                    <span>
                        Market data from <a href="https://finnhub.io" target="_blank" rel="noreferrer">Finnhub</a>
                    </span>
                    <img src={reactLogo} alt="" className="footer-logo" />
                    <span>
                        Made with React
                    </span>
                    <img src={mongoLogo} alt="" className="footer-logo" />
                    <span>
                        Powered by MongoDB
                    </span>
                </div>
            </footer>
        </div>
    );
};

export default Layout;
 