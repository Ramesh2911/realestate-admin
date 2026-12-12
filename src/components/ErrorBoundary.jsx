import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("Admin panel crashed:", error, info);
  }

  render() {
    if (this.state.hasError) {
      const message = String(
        this.state.error?.message || this.state.error || "Unknown error"
      );
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            padding: 24,
            textAlign: "center",
            fontFamily: "Manrope, system-ui, sans-serif",
            background: "#f4f6fa",
            color: "#1e2a3d",
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: "#fdecec",
              color: "#c0392b",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 26,
            }}
          >
            !
          </div>
          <h2 style={{ margin: 0, fontSize: 20 }}>Something went wrong</h2>
          <p
            style={{
              margin: 0,
              maxWidth: 460,
              fontSize: 13,
              color: "#5b6b82",
              wordBreak: "break-word",
            }}
          >
            {message}
          </p>
          <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
            <button
              onClick={() => window.location.reload()}
              style={{
                padding: "9px 18px",
                borderRadius: 8,
                border: "none",
                background: "#1e4c8c",
                color: "#fff",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Reload
            </button>
            <button
              onClick={() => {
                localStorage.clear();
                window.location.href = "/";
              }}
              style={{
                padding: "9px 18px",
                borderRadius: 8,
                border: "1px solid #c9d4e4",
                background: "#fff",
                color: "#1e4c8c",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Go to Login
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
