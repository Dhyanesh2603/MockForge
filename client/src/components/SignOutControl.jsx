import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useMotionValue, useSpring, useReducedMotion } from "framer-motion";
import { LogOut, X } from "lucide-react";

/**
 * React Bits-inspired Magnetic Sign-Out Button + Spotlight Animated Modal
 * Uses spring magnetism (React Bits Magnet), cursor-tracking radial spotlight
 * (React Bits SpotlightCard), and staggered AnimatedContent reveals.
 */
export default function SignOutControl({ onConfirm, userEmail = "" }) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const prefersReduced = useReducedMotion();
  const btnRef = useRef(null);
  const cancelBtnRef = useRef(null);

  // Subtle React Bits Magnet spring pull (±4px)
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const magX = useSpring(rawX, { stiffness: 360, damping: 24, mass: 0.4 });
  const magY = useSpring(rawY, { stiffness: 360, damping: 24, mass: 0.4 });

  const handleMagnetMove = (e) => {
    if (prefersReduced || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
    rawX.set(Math.max(-4, Math.min(4, dx)));
    rawY.set(Math.max(-4, Math.min(4, dy)));
  };

  const handleMagnetLeave = () => {
    rawX.set(0);
    rawY.set(0);
    setHovered(false);
  };

  // Close on Escape and manage initial focus
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !signingOut) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const focusTimer = setTimeout(() => cancelBtnRef.current?.focus(), 40);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(focusTimer);
    };
  }, [open, signingOut]);

  const handleConfirm = async () => {
    try {
      setSigningOut(true);
      await onConfirm();
      setOpen(false);
    } finally {
      setSigningOut(false);
    }
  };

  const springConfig = prefersReduced
    ? { duration: 0.01 }
    : { type: "spring", stiffness: 420, damping: 30, mass: 0.75 };

  return (
    <>
      {/* React Bits Magnetic Expanding Sign-Out Trigger */}
      <motion.button
        ref={btnRef}
        type="button"
        onClick={() => setOpen(true)}
        onMouseEnter={() => setHovered(true)}
        onMouseMove={handleMagnetMove}
        onMouseLeave={handleMagnetLeave}
        aria-label="Sign out"
        title="Sign out"
        style={{
          x: magX,
          y: magY,
          position: "relative",
          minWidth: 40,
          minHeight: 40,
          padding: hovered ? "0 12px" : "0 10px",
          borderRadius: 8,
          border: hovered ? "1px solid var(--red)" : "1px solid var(--border)",
          background: hovered ? "var(--red-subtle)" : "var(--surface)",
          color: hovered ? "var(--red)" : "var(--text2)",
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          overflow: "hidden",
          transition: "border-color 160ms ease, background-color 160ms ease, color 160ms ease, padding 180ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <motion.span
          animate={hovered && !prefersReduced ? { x: 2 } : { x: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          style={{ display: "inline-flex", alignItems: "center" }}
        >
          <LogOut size={16} aria-hidden="true" />
        </motion.span>
        <AnimatePresence initial={false}>
          {hovered && (
            <motion.span
              className="hidden-mobile"
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, width: 0 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              style={{
                fontSize: 13,
                fontWeight: 600,
                whiteSpace: "nowrap",
                overflow: "hidden",
              }}
            >
              Sign out
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      {/* React Bits Spotlight + Spring Animated Pop-up Portal */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                role="presentation"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: prefersReduced ? 0.01 : 0.18 }}
                onClick={(e) => {
                  if (e.target === e.currentTarget && !signingOut) setOpen(false);
                }}
                style={{
                  position: "fixed",
                  inset: 0,
                  zIndex: 9999,
                  background: "rgba(9, 9, 11, 0.52)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 16,
                }}
              >
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="rb-signout-title"
                  aria-describedby="rb-signout-desc"
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
                  transition={springConfig}
                  style={{
                    position: "relative",
                    width: "100%",
                    maxWidth: 410,
                    borderRadius: 14,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    boxShadow: "var(--shadow-md)",
                    overflow: "hidden",
                    padding: 24,
                  }}
                >
                  {/* Top Row: Icon + Close button */}
                  <div style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
                    <motion.div
                      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.04, ...springConfig }}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 10,
                        background: "var(--red-subtle)",
                        border: "1px solid var(--border)",
                        color: "var(--red)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <LogOut size={19} aria-hidden="true" />
                    </motion.div>

                    <button
                      type="button"
                      onClick={() => !signingOut && setOpen(false)}
                      aria-label="Close sign out dialog"
                      className="btn-press"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        border: "1px solid transparent",
                        background: "transparent",
                        color: "var(--text3)",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <X size={17} aria-hidden="true" />
                    </button>
                  </div>

                  {/* Staggered AnimatedContent Text */}
                  <motion.div
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.06, duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    style={{ position: "relative", zIndex: 1 }}
                  >
                    <h2
                      id="rb-signout-title"
                      style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 700, color: "var(--text)" }}
                    >
                      Sign out of MockForge?
                    </h2>
                    <p
                      id="rb-signout-desc"
                      style={{ margin: "0 0 22px", fontSize: 15, color: "var(--text2)", lineHeight: 1.55 }}
                    >
                      {userEmail
                        ? `You are signed in as ${userEmail}. Your saved interviews and scores will remain linked to your account.`
                        : "Your saved interviews and scores will remain linked to your account."}
                    </p>
                  </motion.div>

                  {/* Hairline divider + Action Row */}
                  <motion.div
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.09, duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      position: "relative",
                      zIndex: 1,
                      display: "flex",
                      gap: 10,
                      paddingTop: 16,
                      borderTop: "1px solid var(--border)",
                    }}
                  >
                    <button
                      ref={cancelBtnRef}
                      type="button"
                      disabled={signingOut}
                      onClick={() => setOpen(false)}
                      className="btn-press"
                      style={{
                        flex: 1,
                        minHeight: 44,
                        padding: "0 16px",
                        borderRadius: 10,
                        background: "var(--bg2)",
                        border: "1px solid var(--border)",
                        color: "var(--text)",
                        fontSize: 14,
                        fontWeight: 600,
                        cursor: signingOut ? "not-allowed" : "pointer",
                      }}
                    >
                      Stay signed in
                    </button>

                    <motion.button
                      type="button"
                      disabled={signingOut}
                      onClick={handleConfirm}
                      whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                      style={{
                        flex: 1,
                        minHeight: 44,
                        padding: "0 16px",
                        borderRadius: 10,
                        background: "var(--red)",
                        border: "1px solid var(--red)",
                        color: "#fafaf9",
                        fontSize: 14,
                        fontWeight: 600,
                        cursor: signingOut ? "not-allowed" : "pointer",
                        opacity: signingOut ? 0.7 : 1,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 7,
                      }}
                    >
                      <LogOut size={15} aria-hidden="true" />
                      <span>{signingOut ? "Signing out..." : "Sign out"}</span>
                    </motion.button>
                  </motion.div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
