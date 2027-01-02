import { useState } from "react";
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { auth, googleProvider } from "../../services/firebase";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import api from "../../services/api";
import BrandLogo from "../../components/BrandLogo";

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialMode = searchParams.get("mode") === "create" ? "create" : "signin";
  const [mode, setMode] = useState(initialMode);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const switchMode = (newMode) => {
    setMode(newMode);
    setError("");
    setInfoMessage("");
    setSearchParams({ mode: newMode });
  };

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError("");
      setInfoMessage("");
      const result = await signInWithPopup(auth, googleProvider);
      try {
        const token = await result.user.getIdToken();
        await api.post("/auth/login", {}, { headers: { Authorization: `Bearer ${token}` } });
      } catch (backendErr) {
        console.warn("Backend login sync warning:", backendErr);
      }
      navigate("/dashboard");
    } catch (err) {
      console.error(err);
      setError(err.message || "Google authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfoMessage("");

    try {
      if (mode === "signin") {
        try {
          const userCredential = await signInWithEmailAndPassword(auth, email, password);
          try {
            const token = await userCredential.user.getIdToken();
            await api.post("/auth/login", {}, { headers: { Authorization: `Bearer ${token}` } });
          } catch (backendErr) {
            console.warn("Backend login sync warning:", backendErr);
          }
          navigate("/dashboard");
        } catch (err) {
          console.error("Sign in error:", err.code, err.message);
          if (err.code === "auth/user-not-found") {
            setInfoMessage("No account found with this email. Switching to Create Account...");
            setTimeout(() => switchMode("create"), 1200);
          } else if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password") {
            setError("Invalid email or password. Check your credentials or create an account.");
          } else if (err.code === "auth/invalid-email") {
            setError("Please enter a valid email address.");
          } else {
            setError(err.message || "Sign-in failed. Please check your credentials.");
          }
        }
      } else {
        try {
          const userCredential = await createUserWithEmailAndPassword(auth, email, password);
          if (name.trim()) {
            await updateProfile(userCredential.user, { displayName: name.trim() });
          }
          try {
            const token = await userCredential.user.getIdToken();
            await api.post("/auth/login", {}, { headers: { Authorization: `Bearer ${token}` } });
          } catch (backendErr) {
            console.warn("Backend login sync warning:", backendErr);
          }
          navigate("/dashboard");
        } catch (err) {
          console.error("Create account error:", err.code, err.message);
          if (err.code === "auth/email-already-in-use") {
            setInfoMessage("Account already exists with this email. Switching to Sign In...");
            setTimeout(() => switchMode("signin"), 1200);
          } else if (err.code === "auth/weak-password") {
            setError("Password must be at least 6 characters.");
          } else if (err.code === "auth/invalid-email") {
            setError("Please enter a valid email address.");
          } else {
            setError(err.message || "Could not create account. Please try again.");
          }
        }
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%",
    minHeight: 44,
    padding: "10px 14px",
    borderRadius: 10,
    background: "var(--bg2)",
    border: "1px solid var(--border)",
    color: "var(--text)",
    fontSize: 16,
  };

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)", color: "var(--text)", display: "flex", flexDirection: "column" }}>
      <header style={{ padding: "18px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", maxWidth: 1200, width: "100%", margin: "0 auto" }}>
        <BrandLogo size={28} to="/" />
        <Link
          to="/"
          className="btn-press"
          style={{
            minHeight: 44,
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "0 14px",
            borderRadius: 10,
            border: "1px solid var(--border)",
            background: "var(--surface)",
            color: "var(--text2)",
            textDecoration: "none",
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back home</span>
        </Link>
      </header>

      <main id="main-content" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 24px 64px" }}>
        <div className="workbench-panel afu" style={{ width: "100%", maxWidth: 440, padding: 32 }}>
          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <h1 style={{ fontWeight: 700, fontSize: 24, color: "var(--text)", margin: "0 0 8px" }}>
              {mode === "signin" ? "Sign in to MockForge" : "Create your account"}
            </h1>
            <p style={{ color: "var(--text2)", fontSize: 16, margin: 0 }}>
              {mode === "signin" ? "Access your saved interviews, scores, and 1v1 matches." : "Start practicing technical interviews right away."}
            </p>
          </div>

          {/* Connected Segmented Mode Switcher */}
          <div role="tablist" aria-label="Authentication mode" style={{ display: "flex", borderRadius: 12, background: "var(--bg2)", padding: 4, marginBottom: 20, border: "1px solid var(--border)" }}>
            {[
              { id: "signin", label: "Sign in" },
              { id: "create", label: "Create account" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mode === tab.id}
                onClick={() => switchMode(tab.id)}
                className="btn-press"
                style={{
                  flex: 1,
                  minHeight: 40,
                  borderRadius: 8,
                  border: mode === tab.id ? "1px solid var(--border)" : "1px solid transparent",
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: "pointer",
                  background: mode === tab.id ? "var(--surface)" : "transparent",
                  color: mode === tab.id ? "var(--text)" : "var(--text3)",
                  boxShadow: mode === tab.id ? "var(--shadow-xs)" : "none",
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {mode === "create" && (
              <div>
                <label htmlFor="auth-name" style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", display: "block", marginBottom: 6 }}>
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  style={inputStyle}
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", display: "block", marginBottom: 6 }}>
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                style={inputStyle}
              />
            </div>

            <div>
              <label htmlFor="auth-password" style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", display: "block", marginBottom: 6 }}>
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                style={inputStyle}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-press"
              style={{
                width: "100%",
                minHeight: 46,
                padding: "0 18px",
                borderRadius: 10,
                border: "1px solid var(--border-dark)",
                background: "var(--forge)",
                color: "var(--forge-contrast)",
                fontSize: 14,
                fontWeight: 600,
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.65 : 1,
                marginTop: 4,
              }}
            >
              {loading ? "Processing..." : mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>

          {infoMessage && (
            <div role="status" style={{ marginTop: 16, padding: "12px 14px", background: "var(--amber-subtle)", border: "1px solid var(--amber)", borderRadius: 10, color: "var(--amber)", fontSize: 14, textAlign: "center", fontWeight: 600 }}>
              {infoMessage}
            </div>
          )}

          {error && (
            <div role="alert" style={{ marginTop: 16, padding: "12px 14px", background: "var(--red-subtle)", border: "1px solid var(--red)", borderRadius: 10, color: "var(--red)", fontSize: 14, textAlign: "center" }}>
              {error}
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "22px 0" }}>
            <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
            <span style={{ fontSize: 14, color: "var(--text3)" }}>or</span>
            <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="btn-press"
            style={{
              width: "100%",
              minHeight: 46,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 10,
              padding: "0 18px",
              fontSize: 14,
              fontWeight: 600,
              color: "var(--text)",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.65 : 1,
            }}
          >
            <GoogleIcon />
            <span>Continue with Google</span>
          </button>

          <p style={{ marginTop: 22, marginBottom: 0, textAlign: "center", fontSize: 14, color: "var(--text2)" }}>
            {mode === "signin" ? (
              <>
                No account yet?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("create")}
                  style={{ background: "none", border: "none", color: "var(--text)", fontWeight: 700, textDecoration: "underline", cursor: "pointer", padding: 0, fontSize: 14 }}
                >
                  Create account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  style={{ background: "none", border: "none", color: "var(--text)", fontWeight: 700, textDecoration: "underline", cursor: "pointer", padding: 0, fontSize: 14 }}
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
