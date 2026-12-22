import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaHome, FaExternalLinkAlt } from "react-icons/fa";
import { getPropertyApi } from "../services/auth.api";
import { fmtNum } from "../utils/list";
import { propertyCode } from "../utils/propertyCode";

const fmtPrice = (v) => {
  const n = Number(String(v ?? "").replace(/[^0-9.]/g, "")) || 0;
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  return `₹${fmtNum(n)}`;
};

/**
 * First 5 properties posted by an account + "View all" drill-down
 * into /properties?owner=<id>. Used inside Owners/Brokers/Developers/
 * Buyers profile modals for account-wise checking.
 */
export default function AccountPropertiesPeek({ userId }) {
  const navigate = useNavigate();
  const [state, setState] = useState({
    loading: true,
    rows: [],
    total: 0,
    error: null,
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await getPropertyApi({
          user_id: userId,
          page: 1,
          limit: 5,
        });
        const data = res?.data?.data;
        if (alive) {
          setState({
            loading: false,
            rows: Array.isArray(data?.rows) ? data.rows : [],
            total: Number(data?.meta?.total) || 0,
            error: null,
          });
        }
      } catch {
        if (alive) {
          setState({
            loading: false,
            rows: [],
            total: 0,
            error: "Could not load properties for this account.",
          });
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId]);

  return (
    <div className="lp-peek">
      <div className="lp-peek-head">
        <span>
          <FaHome size={11} style={{ marginRight: 6 }} />
          Properties by this account
        </span>
        <strong>{state.loading ? "…" : fmtNum(state.total)}</strong>
      </div>

      {state.loading ? (
        <div className="lp-peek-list">
          {[0, 1, 2].map((i) => (
            <div className="lp-peek-row" key={i}>
              <div className="lp-skel w40" />
              <div className="lp-skel w20" />
            </div>
          ))}
        </div>
      ) : state.error ? (
        <div className="lp-peek-empty">{state.error}</div>
      ) : state.rows.length === 0 ? (
        <div className="lp-peek-empty">
          This account hasn&apos;t posted any properties yet.
        </div>
      ) : (
        <div className="lp-peek-list">
          {state.rows.map((p) => (
            <div className="lp-peek-row" key={p.id}>
              <div className="lp-peek-title">
                {p.property_title || `Property ${propertyCode(p.id)}`}
              </div>
              <div className="lp-peek-meta">
                {p.city || "Location N/A"} · {fmtPrice(p.price)}
              </div>
            </div>
          ))}
        </div>
      )}

      {!state.loading && !state.error && state.total > 0 && (
        <button
          type="button"
          className="lp-btn lp-btn-primary lp-peek-cta"
          onClick={() => navigate(`/properties?owner=${userId}`)}
        >
          View all {fmtNum(state.total)} properties
          <FaExternalLinkAlt size={10} style={{ marginLeft: 7 }} />
        </button>
      )}
    </div>
  );
}
