import { useEffect, useRef, useState, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  LayoutDashboard,
  Home,
  BrainCircuit,
  Code2,
  Swords,
  BarChart3,
  Menu,
  Sun,
  Moon,
  Plus,
  ChevronDown,
  Search,
  ShieldCheck,
  ArrowRight,
  CornerDownLeft,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { auth } from "../services/firebase";
import { signOut } from "firebase/auth";
import BrandLogo from "./BrandLogo";
import SignOutControl from "./SignOutControl";

const PRACTICE_MENU_ITEMS = [
  {
    to: "/create-interview",
    title: "Proctored mock interview",
    desc: "Role-tailored Q&A with client-side gaze and audio checks.",
    icon: ShieldCheck,
  },
  {
    to: "/coding/new",
    title: "Coding arena",
    desc: "Native Python, C++ 20, Java 21, and Node.js compiler.",
    icon: Code2,
  },
  {
    to: "/clash",
    title: "1v1 code clash",
    desc: "Head-to-head synchronized algorithmic challenge room.",
    icon: Swords,
  },
];

export default function NavBar({ showLogout = true, rightSlot = null, onLogoClick = null, logoTo = null }) {
  const { dark, toggle } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReduced = useReducedMotion();

  const cmdDialogRef = useRef(null);
  const cmdInputRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const closeTimerRef = useRef(null);

  const [hoveredNav, setHoveredNav] = useState(null);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [cmdIndex, setCmdIndex] = useState(0);

  const openCmdPalette = () => {
    setPracticeOpen(false);
    const dlg = cmdDialogRef.current;
    if (dlg && !dlg.open) {
      setCmdQuery("");
      setCmdIndex(0);
      dlg.showModal();
      setTimeout(() => cmdInputRef.current?.focus(), 10);
    }
  };

  const closeCmdPalette = () => {
    const dlg = cmdDialogRef.current;
    if (dlg && dlg.open) dlg.close();
  };

  const confirmLogout = async () => {
    try {
      await signOut(auth);
      navigate("/");
    } catch (e) {
      console.error(e);
    }
  };

  // Close menus on route change
  useEffect(() => {
    setPracticeOpen(false);
    setHoveredNav(null);
    const el = mobileMenuRef.current;
    if (el && el.matches && el.matches(":popover-open")) {
      try {
        el.hidePopover();
      } catch {
        // ignore if unsupported
      }
    }
  }, [location.pathname]);

  // Global Cmd+K / Ctrl+K shortcut for shadcn-style Command Menu
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const dlg = cmdDialogRef.current;
        if (dlg?.open) closeCmdPalette();
        else openCmdPalette();
      } else if (e.key === "Escape" && practiceOpen) {
        setPracticeOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [practiceOpen]);

  const handlePracticeEnter = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setHoveredNav("practice");
    setPracticeOpen(true);
  };

  const handlePracticeLeave = () => {
    closeTimerRef.current = setTimeout(() => {
      setPracticeOpen(false);
    }, 140);
  };

  const isHome = location.pathname === "/";
  const isDashboard = location.pathname.startsWith("/dashboard");
  const isAdaptive = location.pathname.startsWith("/adaptive");
  const isCoding = location.pathname.startsWith("/coding");
  const isClash = location.pathname.startsWith("/clash");
  const isAnalytics = location.pathname.startsWith("/analytics");
  const isCreate = location.pathname.startsWith("/create-interview");
  const isPracticeActive = isAdaptive || isCreate;

  const directNavLinks = user
    ? [
        { id: "dashboard", to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, active: isDashboard },
        { id: "coding", to: "/coding/new", label: "Coding Arena", icon: Code2, active: isCoding },
        { id: "clash", to: "/clash", label: "1v1 Clash", icon: Swords, active: isClash },
        { id: "analytics", to: "/analytics", label: "Analytics", icon: BarChart3, active: isAnalytics },
      ]
    : [
        { id: "home", to: "/", label: "Home", icon: Home, active: isHome },
        { id: "coding", to: "/coding/new", label: "Coding Arena", icon: Code2, active: isCoding },
        { id: "clash", to: "/clash", label: "1v1 Clash", icon: Swords, active: isClash },
      ];

  const mobileLinks = user
    ? [
        { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, active: isDashboard },
        { to: "/adaptive", label: "Adaptive Practice", icon: BrainCircuit, active: isAdaptive },
        { to: "/coding/new", label: "Coding Arena", icon: Code2, active: isCoding },
        { to: "/clash", label: "1v1 Clash", icon: Swords, active: isClash },
        { to: "/analytics", label: "Analytics", icon: BarChart3, active: isAnalytics },
      ]
    : [
        { to: "/", label: "Home", icon: Home, active: isHome },
        { to: "/adaptive", label: "Adaptive Practice", icon: BrainCircuit, active: isAdaptive },
        { to: "/coding/new", label: "Coding Arena", icon: Code2, active: isCoding },
        { to: "/clash", label: "1v1 Clash", icon: Swords, active: isClash },
      ];

  const commandActions = useMemo(() => {
    const items = [
      { id: "adaptive", label: "Start Adaptive Practice", group: "Practice", icon: BrainCircuit, action: () => navigate("/adaptive") },
      { id: "coding", label: "Open Coding Arena", group: "Practice", icon: Code2, action: () => navigate("/coding/new") },
      { id: "clash", label: "Enter 1v1 Code Clash", group: "Practice", icon: Swords, action: () => navigate("/clash") },
      { id: "create", label: "Create Proctored Mock Interview", group: "Practice", icon: Plus, action: () => navigate("/create-interview") },
      ...(user
        ? [
            { id: "dash", label: "Go to Dashboard", group: "Workspace", icon: LayoutDashboard, action: () => navigate("/dashboard") },
            { id: "analytics", label: "View Performance Analytics", group: "Workspace", icon: BarChart3, action: () => navigate("/analytics") },
          ]
        : [
            { id: "home", label: "Go to Home", group: "Navigation", icon: Home, action: () => navigate("/") },
            { id: "login", label: "Sign in to MockForge", group: "Account", icon: ArrowRight, action: () => navigate("/login") },
          ]),
      {
        id: "theme",
        label: dark ? "Switch to Light Mode" : "Switch to Dark Mode",
        group: "Preferences",
        icon: dark ? Sun : Moon,
        action: () => toggle(),
      },
    ];

    const q = cmdQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q));
  }, [cmdQuery, dark, navigate, toggle, user]);

  const handleCmdKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCmdIndex((prev) => (prev + 1) % Math.max(1, commandActions.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCmdIndex((prev) => (prev - 1 + Math.max(1, commandActions.length)) % Math.max(1, commandActions.length));
    } else if (e.key === "Enter" && commandActions[cmdIndex]) {
      e.preventDefault();
      const chosen = commandActions[cmdIndex];
      closeCmdPalette();
      chosen.action();
    }
  };

  const pillSpring = prefersReduced
    ? { duration: 0.01 }
    : { type: "spring", stiffness: 460, damping: 34, mass: 0.6 };

  return (
    <>
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: "var(--surface)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <a href="#main-content" className="skip-link visually-hidden">
          Skip to main content
        </a>

        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "0 20px",
            height: 60,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          {/* Left Cluster: Brand + Shadcn/React-Bits Inline Sliding Menu */}
          <div style={{ display: "flex", alignItems: "center", gap: 20, minWidth: 0 }}>
            <div style={{ flexShrink: 0 }}>
              <BrandLogo size={28} to={logoTo || (user ? "/dashboard" : "/")} onClick={onLogoClick} />
            </div>

            <div
              className="hidden-mobile"
              aria-hidden="true"
              style={{ width: 1, height: 20, background: "var(--border)" }}
            />

            {/* Sliding Pill Navigation (React Bits + Shadcn NavigationMenu) */}
            <nav
              aria-label="Primary"
              className="hidden-mobile"
              onMouseLeave={() => setHoveredNav(null)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 2,
                position: "relative",
              }}
            >
              {/* Practice Rich Dropdown Trigger */}
              <div
                style={{ position: "relative" }}
                onMouseEnter={handlePracticeEnter}
                onMouseLeave={handlePracticeLeave}
              >
                <button
                  type="button"
                  aria-expanded={practiceOpen}
                  aria-haspopup="true"
                  onClick={() => setPracticeOpen((v) => !v)}
                  className="nav-link-item"
                  style={{
                    color: isPracticeActive || practiceOpen ? "var(--text)" : undefined,
                    fontWeight: isPracticeActive ? 600 : 500,
                  }}
                >
                  {hoveredNav === "practice" && (
                    <motion.span
                      layoutId="nav-hover-pill"
                      transition={pillSpring}
                      style={{
                        position: "absolute",
                        inset: 0,
                        borderRadius: 8,
                        background: "var(--bg2)",
                        zIndex: 0,
                      }}
                    />
                  )}
                  <span style={{ position: "relative", zIndex: 1, display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <span>Practice</span>
                    <ChevronDown
                      size={14}
                      aria-hidden="true"
                      style={{
                        transform: practiceOpen ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 160ms cubic-bezier(0.22, 1, 0.36, 1)",
                        opacity: 0.7,
                      }}
                    />
                  </span>
                  {isPracticeActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={pillSpring}
                      style={{
                        position: "absolute",
                        left: 12,
                        right: 12,
                        bottom: -12,
                        height: 2,
                        borderRadius: 2,
                        background: "var(--text)",
                      }}
                    />
                  )}
                </button>

                {/* Shadcn-style 2-Column Dropdown Panel */}
                <AnimatePresence>
                  {practiceOpen && (
                    <motion.div
                      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      onMouseEnter={handlePracticeEnter}
                      onMouseLeave={handlePracticeLeave}
                      style={{
                        position: "absolute",
                        top: "calc(100% + 10px)",
                        left: 0,
                        width: 540,
                        padding: 12,
                        borderRadius: 12,
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        boxShadow: "var(--shadow-md)",
                        display: "grid",
                        gridTemplateColumns: "0.95fr 1.15fr",
                        gap: 10,
                        zIndex: 60,
                      }}
                    >
                      {/* Featured Left Panel (Shadcn NavigationMenu signature) */}
                      <Link
                        to="/adaptive"
                        onClick={() => setPracticeOpen(false)}
                        style={{
                          padding: 18,
                          borderRadius: 8,
                          background: "var(--bg2)",
                          border: "1px solid var(--border)",
                          textDecoration: "none",
                          color: "inherit",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "flex-end",
                          gap: 8,
                        }}
                      >
                        <BrainCircuit size={22} color="var(--text)" aria-hidden="true" style={{ marginBottom: 6 }} />
                        <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text)" }}>
                          Adaptive practice
                        </div>
                        <p style={{ margin: 0, fontSize: 14, color: "var(--text2)", lineHeight: 1.45 }}>
                          Voice and text interviews that dynamically scale with your technical depth.
                        </p>
                      </Link>

                      {/* Right Action List */}
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        {PRACTICE_MENU_ITEMS.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.to}
                              to={item.to}
                              onClick={() => setPracticeOpen(false)}
                              className="nav-dropdown-item"
                            >
                              <Icon size={17} color="var(--text2)" aria-hidden="true" style={{ marginTop: 2, flexShrink: 0 }} />
                              <div>
                                <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", marginBottom: 2 }}>
                                  {item.title}
                                </div>
                                <div style={{ fontSize: 13, color: "var(--text3)", lineHeight: 1.4 }}>
                                  {item.desc}
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Direct Sliding Pill Nav Links */}
              {directNavLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={link.active ? "page" : undefined}
                  onMouseEnter={() => {
                    setHoveredNav(link.id);
                    setPracticeOpen(false);
                  }}
                  className="nav-link-item"
                >
                  {hoveredNav === link.id && (
                    <motion.span
                      layoutId="nav-hover-pill"
                      transition={pillSpring}
                      style={{
                        position: "absolute",
                        inset: 0,
                        borderRadius: 8,
                        background: "var(--bg2)",
                        zIndex: 0,
                      }}
                    />
                  )}
                  <span style={{ position: "relative", zIndex: 1 }}>{link.label}</span>
                  {link.active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={pillSpring}
                      style={{
                        position: "absolute",
                        left: 12,
                        right: 12,
                        bottom: -12,
                        height: 2,
                        borderRadius: 2,
                        background: "var(--text)",
                      }}
                    />
                  )}
                </Link>
              ))}
            </nav>
          </div>

          {/* Right Cluster: Shadcn Command Search (⌘K) + Theme + Account */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            {rightSlot}

            {/* Command Menu Trigger */}
            <button
              type="button"
              onClick={openCmdPalette}
              className="hidden-mobile cmd-trigger"
              aria-label="Open command menu"
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                <Search size={14} aria-hidden="true" />
                <span>Quick jump...</span>
              </span>
              <kbd className="nav-kbd">Ctrl K</kbd>
            </button>

            <motion.button
              type="button"
              onClick={(e) => toggle(e)}
              whileHover={prefersReduced ? undefined : { scale: 1.04 }}
              whileTap={prefersReduced ? undefined : { scale: 0.92 }}
              transition={{ type: "spring", stiffness: 500, damping: 26 }}
              className="theme-btn"
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              style={{
                minWidth: 40,
                minHeight: 40,
                borderRadius: 8,
                border: "1px solid var(--border)",
                background: "var(--surface)",
                color: "var(--text2)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
              }}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={dark ? "sun" : "moon"}
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, rotate: -70, scale: 0.65 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, rotate: 70, scale: 0.65 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                >
                  {dark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
                </motion.span>
              </AnimatePresence>
            </motion.button>

            {user ? (
              <>
                <Link
                  to="/dashboard"
                  title="Go to Dashboard"
                  className="btn-press"
                  style={{
                    minHeight: 40,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    padding: "4px 10px 4px 6px",
                    textDecoration: "none",
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 13,
                      color: "var(--bg)",
                      background: "var(--text)",
                      fontWeight: 700,
                    }}
                  >
                    {user.displayName?.[0]?.toUpperCase() || "U"}
                  </div>
                  <span className="hidden-mobile" style={{ fontSize: 14, color: "var(--text)", fontWeight: 600 }}>
                    {user.displayName?.split(" ")[0] || "Account"}
                  </span>
                </Link>

                {showLogout && (
                  <SignOutControl onConfirm={confirmLogout} userEmail={user.email || ""} />
                )}
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden-mobile btn-press"
                  style={{
                    minHeight: 40,
                    padding: "0 14px",
                    borderRadius: 8,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    color: "var(--text)",
                    fontSize: 14,
                    fontWeight: 600,
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  Sign in
                </Link>

                <Link
                  to="/login?mode=create"
                  className="btn-press"
                  style={{
                    minHeight: 40,
                    padding: "0 14px",
                    borderRadius: 8,
                    background: "var(--forge)",
                    border: "1px solid var(--border-dark)",
                    color: "var(--forge-contrast)",
                    fontSize: 14,
                    fontWeight: 600,
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  Get started
                </Link>
              </>
            )}

            {/* Mobile Popover Menu Trigger (44x44px tap target) */}
            <button
              type="button"
              className="show-mobile-only btn-press"
              popoverTarget="mobile-nav-menu"
              popoverTargetAction="toggle"
              aria-controls="mobile-nav-menu"
              aria-label="Open navigation menu"
              style={{
                minWidth: 44,
                minHeight: 44,
                borderRadius: 8,
                border: "1px solid var(--border)",
                background: "var(--surface)",
                color: "var(--text)",
                cursor: "pointer",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Menu size={18} aria-hidden="true" />
            </button>

            <div
              id="mobile-nav-menu"
              ref={mobileMenuRef}
              popover="auto"
              className="mobile-nav-popover"
            >
              <nav aria-label="Mobile" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {mobileLinks.map((link) => {
                  const Icon = link.icon;
                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      aria-current={link.active ? "page" : undefined}
                      className="nav-link-item"
                      style={{
                        width: "100%",
                        minHeight: 44,
                        padding: "10px 12px",
                        background: link.active ? "var(--bg2)" : "transparent",
                      }}
                    >
                      <Icon size={16} aria-hidden="true" />
                      <span>{link.label}</span>
                    </Link>
                  );
                })}
                {user ? (
                  <Link
                    to="/create-interview"
                    className="nav-link-item"
                    style={{
                      width: "100%",
                      minHeight: 44,
                      padding: "10px 12px",
                      marginTop: 4,
                      background: "var(--forge)",
                      color: "var(--forge-contrast)",
                      fontWeight: 600,
                    }}
                  >
                    <Plus size={16} aria-hidden="true" />
                    <span>New interview</span>
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    className="nav-link-item"
                    style={{ width: "100%", minHeight: 44, padding: "10px 12px", marginTop: 4 }}
                  >
                    <span>Sign in</span>
                  </Link>
                )}
              </nav>
            </div>
          </div>
        </div>
      </header>

      {/* Shadcn-style Command Palette Dialog (Ctrl+K / Cmd+K) */}
      <dialog
        ref={cmdDialogRef}
        className="cmd-dialog"
        aria-label="Command menu"
        onClick={(e) => {
          if (e.target === cmdDialogRef.current) closeCmdPalette();
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
          <Search size={16} color="var(--text3)" aria-hidden="true" />
          <input
            ref={cmdInputRef}
            type="text"
            value={cmdQuery}
            onChange={(e) => {
              setCmdQuery(e.target.value);
              setCmdIndex(0);
            }}
            onKeyDown={handleCmdKeyDown}
            placeholder="Type a command or jump to a page..."
            style={{
              flex: 1,
              border: "none",
              background: "transparent",
              color: "var(--text)",
              fontSize: 16,
              outline: "none",
              padding: 0,
            }}
          />
          <kbd className="nav-kbd">Esc</kbd>
        </div>

        <div style={{ maxHeight: 340, overflowY: "auto", padding: 8 }}>
          {commandActions.length === 0 ? (
            <div style={{ padding: "24px 12px", textAlign: "center", fontSize: 14, color: "var(--text3)" }}>
              No matching commands.
            </div>
          ) : (
            commandActions.map((item, idx) => {
              const Icon = item.icon;
              const selected = idx === cmdIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setCmdIndex(idx)}
                  onClick={() => {
                    closeCmdPalette();
                    item.action();
                  }}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "none",
                    background: selected ? "var(--bg2)" : "transparent",
                    color: "var(--text)",
                    fontSize: 14,
                    fontWeight: selected ? 600 : 500,
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                    <Icon size={16} color={selected ? "var(--text)" : "var(--text3)"} aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--text3)" }}>
                    <span>{item.group}</span>
                    {selected && <CornerDownLeft size={13} aria-hidden="true" />}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </dialog>
    </>
  );
}
