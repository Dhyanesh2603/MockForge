import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * BrandLogo: crisp curved emblem paired with strong architectural wordmark.
 */
export default function BrandLogo({ size = 30, showText = true, to = null, onClick = null }) {
  const { user } = useAuth();
  const targetLink = to !== null ? to : (user ? "/dashboard" : "/");

  const handleClick = (e) => {
    if (onClick) {
      e.preventDefault();
      onClick(e);
    }
  };

  const logoIcon = (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 8,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--text)",
        border: "1px solid var(--border-strong)",
        flexShrink: 0,
      }}
    >
      <svg
        width={size * 0.55}
        height={size * 0.55}
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--bg)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 18l6-6-6-6" />
        <path d="M8 6L2 12l6 6" />
        <circle cx="12" cy="12" r="2.2" fill="var(--amber)" stroke="none" />
      </svg>
    </div>
  );

  if (!showText) {
    return (
      <Link to={targetLink} onClick={handleClick} aria-label="MockForge Home" style={{ display: "inline-flex", textDecoration: "none" }}>
        {logoIcon}
      </Link>
    );
  }

  return (
    <Link
      to={targetLink}
      onClick={handleClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        textDecoration: "none",
        flexShrink: 0,
      }}
    >
      {logoIcon}
      <span
        style={{
          fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif",
          fontWeight: 800,
          fontSize: Math.max(17, Math.round(size * 0.62)),
          color: "var(--text)",
          letterSpacing: "-0.03em",
          lineHeight: 1,
        }}
      >
        MockForge
      </span>
    </Link>
  );
}
