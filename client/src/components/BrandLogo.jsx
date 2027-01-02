import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * BrandLogo: Geometric M-anvil monogram with a single burnt-amber forge spark,
 * paired with a sharp architectural two-weight wordmark.
 */
export default function BrandLogo({ size = 30, showText = true, to = null, onClick = null }) {
  const { user } = useAuth();
  const targetLink = to !== null ? to : user ? "/dashboard" : "/";

  const handleClick = (e) => {
    if (onClick) {
      e.preventDefault();
      onClick(e);
    }
  };

  const logoMark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0, display: "block" }}
    >
      <rect width="32" height="32" rx="8" fill="var(--text)" />
      {/* Precision geometric M-chevron forge mark */}
      <path
        d="M7.5 23V9.5H10.8L16 16.4L21.2 9.5H24.5V23H21.4V14.3L16 21.3L10.6 14.3V23H7.5Z"
        fill="var(--bg)"
      />
      {/* Single burnt-amber forge spark nested in the top V-notch */}
      <path d="M16 6.2L18.4 8.6L16 11L13.6 8.6L16 6.2Z" fill="var(--amber)" />
    </svg>
  );

  if (!showText) {
    return (
      <Link
        to={targetLink}
        onClick={handleClick}
        aria-label="MockForge Home"
        style={{ display: "inline-flex", textDecoration: "none" }}
      >
        {logoMark}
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
      {logoMark}
      <span
        style={{
          fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif",
          fontSize: Math.max(17, Math.round(size * 0.62)),
          letterSpacing: "-0.035em",
          lineHeight: 1,
          display: "inline-flex",
          alignItems: "baseline",
        }}
      >
        <span style={{ fontWeight: 800, color: "var(--text)" }}>Mock</span>
        <span style={{ fontWeight: 500, color: "var(--text2)" }}>Forge</span>
      </span>
    </Link>
  );
}
