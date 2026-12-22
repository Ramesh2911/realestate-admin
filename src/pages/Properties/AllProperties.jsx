import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaBuilding,
  FaCheckCircle,
  FaClock,
  FaRupeeSign,
  FaMapMarkerAlt,
  FaEye,
  FaCheck,
  FaTimes,
  FaTrash,
  FaSyncAlt,
  FaDownload,
  FaPlus,
  FaStar,
  FaEdit,
  FaPhone,
  FaCopy,
  FaFire,
  FaBed,
  FaBath,
  FaCar,
  FaCouch,
  FaKey,
  FaHardHat,
  FaCalendarAlt,
  FaDoorOpen,
  FaImages,
  FaLayerGroup,
  FaShieldAlt,
  FaExternalLinkAlt,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";
import {
  getPropertyApi,
  getPropertyByIdApi,
  approvePropertyApi,
  rejectPropertyApi,
  deletePropertyApi,
  makeFeaturedApi,
  verifyPropertyApi,
  getOwnerApi,
} from "../../services/auth.api";
import PropertyEditModal from "./PropertyEditModal";
import { propertyCode } from "../../utils/propertyCode";
import {
  ListHero,
  StatGrid,
  Toolbar,
  ListTable,
  Pager,
  Modal,
  Confirm,
  StatusPill,
  VerifyChips,
} from "../../components/ListUI";
import {
  useDebounced,
  fmtNum,
  formatCr,
  downloadCsv,
} from "../../utils/list";

const EMPTY = {
  title: "No properties found",
  sub: "Try a different title, city or property ID.",
};

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";
const API_ORIGIN = API_BASE.replace(/\/api\/v\d+\/?$/, "");

const resolveImageUrl = (src) => {
  if (!src) return "";
  const value = String(src).trim();
  if (!value) return "";
  if (/^(https?:)?\/\//i.test(value) || /^(data|blob):/i.test(value)) return value;
  return `${API_ORIGIN}${value.startsWith("/") ? "" : "/"}${value}`;
};

const fmtDate = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const statusOf = (r) => r.property_status || "Pending";

const statusGroup = (s) => {
  if (s === "Approved" || s === "Available") return "Approved";
  if (s === "Rejected") return "Rejected";
  return "Pending";
};

const statusTone = (s) => {
  const g = statusGroup(s);
  if (g === "Approved") return "green";
  if (g === "Rejected") return "red";
  return "amber";
};

const PUBLIC_SITE = "https://edgemilerealty.tech";

const copyText = async (text, okMsg) => {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(String(text));
    toast.success(okMsg);
  } catch {
    toast.error("Could not copy to clipboard.");
  }
};

const initialsOf = (name) => {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return parts
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
};

const AllProperties = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [city, setCity] = useState("all");
  const [owner, setOwner] = useState("");
  const [owners, setOwners] = useState([]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [view, setView] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [delTarget, setDelTarget] = useState(null);
  const [delBusy, setDelBusy] = useState(false);
  const [editId, setEditId] = useState(null);
  const dq = useDebounced(q, 300);

  // Account drill-down: /properties?owner=<user_id> (from Owners/Brokers/…)
  useEffect(() => {
    const o = searchParams.get("owner");
    if (o) setOwner(o);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Owner dropdown options (accounts that have posted properties)
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await getOwnerApi({ page: 1, limit: 500 });
        const data = res?.data?.data;
        const rows = data && Array.isArray(data.rows) ? data.rows : [];
        if (alive) setOwners(rows);
      } catch {
        /* dropdown stays empty — filter still works via ?owner= */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const roleId = useMemo(() => {
    try {
      return Number(
        JSON.parse(localStorage.getItem("user") || "{}").role_id ?? NaN
      );
    } catch {
      return NaN;
    }
  }, []);

  const loadData = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const params = { page, limit: perPage };
      const term = dq.trim();
      if (term) params.search = term;
      if (status !== "all") params.status = status;
      if (city !== "all") params.city = city;
      if (owner) params.user_id = owner;
      const response = await getPropertyApi(params);
      const data = response?.data?.data;
      if (data && Array.isArray(data.rows)) {
        const fresh = data.rows;
        setProperties(fresh);
        if (data.meta) setMeta(data.meta);
        setView((prev) =>
          prev ? fresh.find((x) => x.id === prev.id) || prev : null
        );
      } else {
        const legacy = Array.isArray(data) ? data : [];
        setProperties(legacy);
      }
    } catch (err) {
      setError(err?.message || "Unable to load properties. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page, perPage, dq, status, city, owner]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = () => {
    setLoading(true);
    loadData();
  };

  const onSearch = (v) => {
    setQ(v);
    setPage(1);
  };

  const onStatus = (k) => {
    setStatus(k);
    setPage(1);
  };

  const onCity = (v) => {
    setCity(v);
    setPage(1);
  };

  const onOwner = (v) => {
    setOwner(v);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (v) next.set("owner", v);
    else next.delete("owner");
    setSearchParams(next, { replace: true });
  };

  // Server handles search/status/city/owner filtering + pagination now —
  // `properties` holds only the current page of matching rows.
  const filtered = properties;

  const cities = useMemo(() => {
    if (meta?.cities) return meta.cities;
    return Array.from(
      new Set(properties.map((p) => p.city).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
  }, [meta, properties]);

  const stats = useMemo(() => {
    if (meta) {
      const pct = meta.total
        ? Math.round((meta.approved / meta.total) * 100)
        : 0;
      return [
        { label: "Tracked Assets", value: fmtNum(meta.total), icon: FaBuilding, tone: "blue" },
        { label: "Approved & Live", value: fmtNum(meta.approved), sub: `${pct}% of portfolio`, icon: FaCheckCircle, tone: "green" },
        { label: "Pending Review", value: fmtNum(meta.pending), sub: "awaiting verification", icon: FaClock, tone: "amber" },
        { label: "Portfolio Value", value: formatCr(meta.value), sub: "sum of listed prices", icon: FaRupeeSign, tone: "slate" },
      ];
    }
    const approved = properties.filter(
      (p) => statusGroup(statusOf(p)) === "Approved"
    ).length;
    const pending = properties.filter(
      (p) => statusGroup(statusOf(p)) === "Pending"
    ).length;
    const value = properties.reduce(
      (acc, p) => acc + (Number(String(p.price ?? "").replace(/[^0-9.]/g, "")) || 0),
      0
    );
    const pct = properties.length
      ? Math.round((approved / properties.length) * 100)
      : 0;
    return [
      { label: "Tracked Assets", value: fmtNum(properties.length), icon: FaBuilding, tone: "blue" },
      { label: "Approved & Live", value: fmtNum(approved), sub: `${pct}% of portfolio`, icon: FaCheckCircle, tone: "green" },
      { label: "Pending Review", value: fmtNum(pending), sub: "awaiting verification", icon: FaClock, tone: "amber" },
      { label: "Portfolio Value", value: formatCr(value), sub: "sum of listed prices", icon: FaRupeeSign, tone: "slate" },
    ];
  }, [meta, properties]);

  const pills = useMemo(() => {
    if (meta) {
      return [
        { key: "all", label: "All", count: meta.total },
        { key: "Approved", label: "Approved", count: meta.approved },
        { key: "Pending", label: "Pending", count: meta.pending },
        { key: "Rejected", label: "Rejected", count: meta.rejected },
      ];
    }
    const approved = properties.filter(
      (p) => statusGroup(statusOf(p)) === "Approved"
    ).length;
    const pending = properties.filter(
      (p) => statusGroup(statusOf(p)) === "Pending"
    ).length;
    return [
      { key: "all", label: "All", count: properties.length },
      { key: "Approved", label: "Approved", count: approved },
      { key: "Pending", label: "Pending", count: pending },
      { key: "Rejected", label: "Rejected", count: properties.length - approved - pending },
    ];
  }, [meta, properties]);

  useEffect(() => {
    if (!lightbox) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        setLightbox(null);
        return;
      }
      if (e.key === "ArrowLeft") {
        setLightbox((l) =>
          l ? { ...l, index: (l.index - 1 + l.list.length) % l.list.length } : l
        );
      } else if (e.key === "ArrowRight") {
        setLightbox((l) =>
          l ? { ...l, index: (l.index + 1) % l.list.length } : l
        );
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [lightbox]);

  const openView = async (row) => {
    setView(row);
    setViewLoading(true);
    try {
      const res = await getPropertyByIdApi(row.id);
      const full = res?.data?.data;
      if (full) setView((prev) => ({ ...(prev || row), ...full }));
    } catch {
      /* keep list-row fallback */
    } finally {
      setViewLoading(false);
    }
  };

  const executeStatusUpdate = async (id, type, comment) => {
    const toastId = toast.loading(
      `${type === "approve" ? "Approving" : "Rejecting"} property status…`
    );
    try {
      if (type === "approve") {
        await approvePropertyApi(id, { comments: comment, comment });
      } else {
        await rejectPropertyApi(id, { comments: comment, comment });
      }
      await loadData();
      toast.update(toastId, {
        render: "Property verification status updated successfully!",
        type: "success",
        isLoading: false,
        autoClose: 3000,
      });
    } catch (err) {
      toast.update(toastId, {
        render:
          err?.response?.data?.message || `Failed to ${type} property.`,
        type: "error",
        isLoading: false,
        autoClose: 4000,
      });
    }
  };

  const handleFeatured = async (row) => {
    const next = Number(row.featured) ? 0 : 1;
    const toastId = toast.loading(
      next ? "Marking property as featured." : "Removing featured."
    );
    try {
      await makeFeaturedApi(row.id, next);
      await loadData();
      toast.update(toastId, {
        render: next
          ? "Property marked as Featured."
          : "Property removed from Featured.",
        type: "success",
        isLoading: false,
        autoClose: 3000,
      });
    } catch (err) {
      toast.update(toastId, {
        render: err?.response?.data?.message || "Failed to update featured.",
        type: "error",
        isLoading: false,
        autoClose: 4000,
      });
    }
  };

  // Super Admin's personal legal verification — independent of approval.
  const handleVerify = async (row) => {
    const next = Number(row.is_verified) ? 0 : 1;
    const toastId = toast.loading(
      next ? "Marking property as verified." : "Removing verification."
    );
    try {
      await verifyPropertyApi(row.id, next);
      await loadData();
      if (view?.id === row.id) {
        setView((prev) => ({ ...(prev || row), is_verified: next }));
      }
      toast.update(toastId, {
        render: next
          ? `${propertyCode(row.id)} marked as Verified.`
          : `Verification removed from ${propertyCode(row.id)}.`,
        type: "success",
        isLoading: false,
        autoClose: 3000,
      });
    } catch (err) {
      toast.update(toastId, {
        render: err?.response?.data?.message || "Failed to update verification.",
        type: "error",
        isLoading: false,
        autoClose: 4000,
      });
    }
  };

  const handleApprove = (id) => {
    let commentText = "Approved";
    toast(
      ({ closeToast }) => (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <strong style={{ fontSize: "13px", color: "#1b2b4b" }}>
            Approve Property {propertyCode(id)}
          </strong>
          <input
            type="text"
            defaultValue={commentText}
            onChange={(e) => {
              commentText = e.target.value;
            }}
            placeholder="Approval comment…"
            style={{
              padding: "6px 8px",
              borderRadius: "6px",
              border: "1px solid #dce8d8",
              fontSize: "12px",
            }}
          />
          <div
            style={{
              display: "flex",
              gap: "6px",
              justifyContent: "flex-end",
              marginTop: "4px",
            }}
          >
            <button
              onClick={closeToast}
              style={{
                padding: "5px 10px",
                background: "#F5FAF3",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "12px",
              }}
            >
              Cancel
            </button>
            <button
              onClick={() => {
                closeToast();
                executeStatusUpdate(id, "approve", commentText);
              }}
              style={{
                padding: "5px 12px",
                background: "#16a34a",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "bold",
                fontSize: "12px",
              }}
            >
              Approve
            </button>
          </div>
        </div>
      ),
      { autoClose: false, closeOnClick: false }
    );
  };

  const handleReject = (id) => {
    let commentText = "Verification failed";
    toast(
      ({ closeToast }) => (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <strong style={{ fontSize: "13px", color: "#dc2626" }}>
            Reject Property {propertyCode(id)}
          </strong>
          <input
            type="text"
            defaultValue={commentText}
            onChange={(e) => {
              commentText = e.target.value;
            }}
            placeholder="Rejection reason…"
            style={{
              padding: "6px 8px",
              borderRadius: "6px",
              border: "1px solid #dce8d8",
              fontSize: "12px",
            }}
          />
          <div
            style={{
              display: "flex",
              gap: "6px",
              justifyContent: "flex-end",
              marginTop: "4px",
            }}
          >
            <button
              onClick={closeToast}
              style={{
                padding: "5px 10px",
                background: "#F5FAF3",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "12px",
              }}
            >
              Cancel
            </button>
            <button
              onClick={() => {
                closeToast();
                executeStatusUpdate(id, "reject", commentText);
              }}
              style={{
                padding: "5px 12px",
                background: "#dc2626",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "bold",
                fontSize: "12px",
              }}
            >
              Reject
            </button>
          </div>
        </div>
      ),
      { autoClose: false, closeOnClick: false }
    );
  };

  const confirmDelete = async () => {
    if (!delTarget) return;
    setDelBusy(true);
    try {
      await deletePropertyApi(delTarget.id);
      setDelTarget(null);
      toast.success("Property record deleted.");
      await loadData();
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to delete property."
      );
    } finally {
      setDelBusy(false);
    }
  };

  const columns = [
    {
      key: "id",
      label: "Property ID",
      sortable: true,
      width: "115px",
      cell: (r) => <span className="lp-id">{propertyCode(r.id)}</span>,
    },
    {
      key: "property_title",
      label: "Listing",
      sortable: true,
      sortValue: (r) => r.property_title || r.title || "",
      cell: (r) => (
        <div style={{ minWidth: 0 }}>
          <div
            className="lp-user-name"
            title={r.property_title || r.title || "Untitled Property"}
          >
            {r.property_title || r.title || "Untitled Property"}
          </div>
          <div className="lp-cell-sub lp-nowrap">
            <FaMapMarkerAlt size={9} style={{ marginRight: 4 }} />
            {r.city
              ? `${r.city}${r.state ? `, ${r.state}` : ""}`
              : r.address || "Location N/A"}
          </div>
        </div>
      ),
    },
    {
      key: "poster_name",
      label: "Posted By",
      sortable: true,
      sortValue: (r) => r.poster_name || "",
      cell: (r) =>
        r.poster_name ? (
          <div style={{ minWidth: 0 }}>
            <div className="lp-user-name" title={r.poster_name}>
              {r.poster_name}
            </div>
            <div className="lp-cell-sub lp-nowrap">
              {r.poster_role || r.poster_phone || "—"}
            </div>
          </div>
        ) : (
          <span style={{ color: "#94a3b8" }}>Direct</span>
        ),
    },
    {
      key: "price",
      label: "Valuation",
      sortable: true,
      sortValue: (r) => Number(String(r.price ?? "").replace(/[^0-9.]/g, "")) || 0,
      align: "right",
      cell: (r) => (
        <span className="lp-money">
          ₹{fmtNum(Number(String(r.price ?? "").replace(/[^0-9.]/g, "")) || 0)}
        </span>
      ),
    },
    {
      key: "property_status",
      label: "Global Status",
      sortable: true,
      sortValue: (r) => statusGroup(statusOf(r)),
      cell: (r) => (
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <StatusPill tone={statusTone(statusOf(r))}>{statusOf(r)}</StatusPill>
          {Number(r.is_verified) ? (
            <StatusPill tone="green">
              <FaCheck size={9} style={{ marginRight: 4 }} />
              Verified
            </StatusPill>
          ) : null}
          {Number(r.featured) ? (
            <StatusPill tone="amber">Featured</StatusPill>
          ) : null}
          {Number(r.popular) ? (
            <StatusPill tone="red">Popular</StatusPill>
          ) : null}
        </div>
      ),
    },
    {
      key: "verify",
      label: "Verifications",
      width: "118px",
      cell: (r) => (
        <VerifyChips
          superStatus={r.super_admin_status || "Pending"}
          adminA={r.admin_a_status || "Pending"}
          adminB={r.admin_b_status || "Pending"}
        />
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "center",
      width: "240px",
      cell: (r) => (
        <div className="lp-actions-cell">
          <button
            type="button"
            className="lp-icon-btn tone-blue"
            title="View details"
            aria-label={`View property ${r.id}`}
            onClick={() => {
              setEditId(null);
              openView(r);
            }}
          >
            <FaEye />
          </button>
          <button
            type="button"
            className="lp-icon-btn tone-amber"
            title="Edit property"
            aria-label={`Edit property ${r.id}`}
            onClick={() => {
              setView(null);
              setEditId(r.id);
            }}
          >
            <FaEdit />
          </button>
          {roleId === 1 && (
            <>
              <button
                type="button"
                className={`lp-icon-btn ${Number(r.is_verified) ? "tone-green" : "tone-blue"}`}
                title={
                  Number(r.is_verified)
                    ? "Verified by Super Admin — click to remove verification"
                    : "Mark as legally verified (Super Admin only)"
                }
                aria-label={
                  Number(r.is_verified)
                    ? `Remove verification from property ${r.id}`
                    : `Verify property ${r.id}`
                }
                onClick={() => handleVerify(r)}
              >
                <FaShieldAlt
                  style={{
                    color: Number(r.is_verified) ? "#16a34a" : "var(--primary-blue)",
                    fill: Number(r.is_verified) ? "#16a34a" : "currentColor",
                  }}
                />
              </button>
              <button
                type="button"
                className={`lp-icon-btn ${Number(r.featured) ? "tone-amber" : "tone-blue"}`}
                title={
                  Number(r.featured)
                    ? "Remove from Featured Properties"
                    : "Mark as Featured Property"
                }
                aria-label={`Toggle featured for property ${r.id}`}
                onClick={() => handleFeatured(r)}
              >
                <FaStar
                  style={{
                    color: Number(r.featured) ? "#f59e0b" : undefined,
                    fill: Number(r.featured) ? "#f59e0b" : "currentColor",
                  }}
                />
              </button>
            </>
          )}
          {statusGroup(statusOf(r)) === "Approved" ? (
            <StatusPill tone="green">Approved</StatusPill>
          ) : (
            (() => {
              const own =
                roleId === 1
                  ? r.super_admin_status || "Pending"
                  : roleId === 2
                    ? r.admin_a_status || "Pending"
                    : roleId === 3
                      ? r.admin_b_status || "Pending"
                      : "Pending";
              return (
                <>
                  <button
                    type="button"
                    className="lp-icon-btn tone-green"
                    title={
                      own === "Approved"
                        ? "Approved — click to change decision"
                        : "Approve entry"
                    }
                    aria-label={`Approve property ${r.id}`}
                    onClick={() => handleApprove(r.id)}
                  >
                    <FaCheck />
                  </button>
                  <button
                    type="button"
                    className="lp-icon-btn tone-red"
                    title={
                      own === "Rejected"
                        ? "Rejected — click to change decision"
                        : "Reject entry"
                    }
                    aria-label={`Reject property ${r.id}`}
                    onClick={() => handleReject(r.id)}
                  >
                    <FaTimes />
                  </button>
                </>
              );
            })()
          )}
          <button
            type="button"
            className="lp-icon-btn tone-red"
            title="Delete record"
            aria-label={`Delete property ${r.id}`}
            onClick={() => setDelTarget(r)}
          >
            <FaTrash />
          </button>
        </div>
      ),
    },
  ];

  const total = meta ? meta.total : filtered.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const cur = Math.min(page, pages);
  const slice = filtered;

  const exportCsv = async () => {
    try {
      const params = { page: 1, limit: 5000 };
      const term = dq.trim();
      if (term) params.search = term;
      if (status !== "all") params.status = status;
      if (city !== "all") params.city = city;
      if (owner) params.user_id = owner;
      const res = await getPropertyApi(params);
      const data = res?.data?.data;
      const rows =
        data && Array.isArray(data.rows)
          ? data.rows
          : Array.isArray(data)
            ? data
            : [];
      downloadCsv(
        `properties-${new Date().toISOString().slice(0, 10)}.csv`,
        rows,
        [
          { label: "Property ID", value: (r) => propertyCode(r.id) },
          { label: "Title", value: (r) => r.property_title || r.title || "" },
          { label: "Type", value: (r) => r.property_type || "" },
          { label: "City", value: (r) => r.city || "" },
          { label: "Address", value: (r) => r.address || "" },
          { label: "Price", value: (r) => r.price || 0 },
          { label: "Posted By", value: (r) => r.poster_name || "" },
          { label: "Status", value: (r) => statusOf(r) },
          { label: "Admin A", value: (r) => r.admin_a_status || "Pending" },
          { label: "Admin B", value: (r) => r.admin_b_status || "Pending" },
          { label: "Super Admin", value: (r) => r.super_admin_status || "Pending" },
        ]
      );
    } catch {
      toast.error("Could not export properties.");
    }
  };

  const filtersActive =
    q !== "" || status !== "all" || city !== "all" || owner !== "";

  return (
    <div className="lp-page">
      <ListHero
        eyebrow="Master Inventory"
        sub="Every listed asset with multi-tier verification state, valuation and review controls."
        actions={
          <>
            <button
              type="button"
              className="lp-btn lp-btn-ghost"
              onClick={handleRefresh}
              disabled={loading}
            >
              <FaSyncAlt className={loading ? "lp-spin" : ""} size={13} />
              Refresh
            </button>
            <button
              type="button"
              className="lp-btn lp-btn-ghost"
              onClick={exportCsv}
              disabled={loading || !!error}
            >
              <FaDownload size={13} />
              Export CSV
            </button>
            <button
              type="button"
              className="lp-btn lp-btn-primary"
              onClick={() => navigate("/add-property")}
            >
              <FaPlus size={12} />
              Add Property
            </button>
          </>
        }
      >
        All Live <span className="lp-accent">Properties</span>
      </ListHero>

      <StatGrid stats={stats} />

      <Toolbar
        search={q}
        onSearch={onSearch}
        placeholder="Search title, city, address or property ID…"
        pills={pills}
        activePill={status}
        onPill={onStatus}
        filters={
          <>
            <select
              className="lp-select"
              value={city}
              onChange={(e) => onCity(e.target.value)}
              aria-label="Filter by city"
            >
              <option value="all">All cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              className="lp-select"
              value={
                owner && !owners.some((o) => String(o.id) === String(owner))
                  ? "__owner_missing__"
                  : owner
              }
              onChange={(e) => onOwner(e.target.value)}
              aria-label="Filter by account (poster)"
            >
              <option value="">All accounts</option>
              {owners.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.full_name || o.email || `Owner #${o.id}`}
                </option>
              ))}
              {owner &&
                !owners.some((o) => String(o.id) === String(owner)) && (
                  <option value="__owner_missing__" disabled>
                    {`Owner #${owner}`}
                  </option>
                )}
            </select>
          </>
        }
        activeCount={filtersActive ? "Filters active" : ""}
        onClear={
          filtersActive
            ? () => {
                setQ("");
                setStatus("all");
                setCity("all");
                setOwner("");
                setPage(1);
                const next = new URLSearchParams(searchParams);
                next.delete("owner");
                setSearchParams(next, { replace: true });
              }
            : null
        }
      />

      <div className="lp-panel">
        <div className="lp-panel-head">
          <div>
            <div className="lp-panel-title">Properties</div>
            <div className="lp-panel-sub">
              {loading
                ? "Loading…"
                : `${fmtNum(total)} listings${
                    filtersActive ? " matching filters" : ""
                  }`}
            </div>
          </div>
        </div>

        <ListTable
          columns={columns}
          rows={slice}
          rowKey={(r) => r.id}
          loading={loading}
          error={error}
          onRetry={handleRefresh}
          empty={EMPTY}
          initialSort={{ key: "id", dir: "desc" }}
        />

        {!loading && !error && total > 0 && (
          <Pager
            total={total}
            page={cur}
            onPage={setPage}
            perPage={perPage}
            onPerPage={(n) => {
              setPerPage(n);
              setPage(1);
            }}
          />
        )}
      </div>

      <Modal
        open={!!view}
        onClose={() => {
          setView(null);
          setLightbox(null);
        }}
        size="xl"
        title="Property Details"
        sub={view ? `${propertyCode(view.id)} · full listing record` : ""}
        footer={
          view ? (
            <>
              <button
                type="button"
                className="lp-btn lp-btn-ghost"
                onClick={() =>
                  copyText(
                    `${PUBLIC_SITE}/properties/details/${view.id}`,
                    "Property link copied."
                  )
                }
              >
                <FaCopy size={12} />
                Copy Link
              </button>
              <button
                type="button"
                className="lp-btn lp-btn-primary"
                onClick={() => {
                  setEditId(view.id);
                  setView(null);
                }}
              >
                <FaEdit size={12} />
                Edit
              </button>
              <button
                type="button"
                className="lp-btn lp-btn-danger"
                onClick={() => {
                  setDelTarget(view);
                  setView(null);
                }}
              >
                <FaTrash size={12} />
                Delete
              </button>
            </>
          ) : null
        }
      >
        {view &&
          (() => {
            const images = Array.isArray(view.images) ? view.images : [];
            const price =
              Number(String(view.price ?? "").replace(/[^0-9.]/g, "")) || 0;
            const area = Number(view.area) || 0;
            const psf = area > 0 ? Math.round(price / area) : 0;
            const addressLine = [
              view.address,
              view.city,
              view.state,
              view.pincode,
            ]
              .filter(Boolean)
              .join(", ");
            const fullAddress = [
              view.address,
              view.city,
              view.state,
              view.country,
            ]
              .filter(Boolean)
              .join(", ");
            const mapHref =
              view.latitude && view.longitude
                ? `https://www.google.com/maps/search/?api=1&query=${view.latitude},${view.longitude}`
                : addressLine
                  ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressLine)}`
                  : null;
            const posterName = String(view.poster_name || "").trim();
            const specs = [
              { icon: FaBed, k: "Bedrooms", v: view.bedroom || "—" },
              { icon: FaBath, k: "Bathrooms", v: view.bathroom || "—" },
              { icon: FaDoorOpen, k: "Balconies", v: view.balcony || "—" },
              { icon: FaCar, k: "Parking", v: view.parking || "—" },
              { icon: FaCouch, k: "Furnishing", v: view.furnishing || "—" },
              { icon: FaKey, k: "Ownership", v: view.ownership || "—" },
              {
                icon: FaHardHat,
                k: "Construction",
                v: view.construction_status || "—",
              },
              {
                icon: FaCalendarAlt,
                k: "Possession",
                v: fmtDate(view.possession_date),
              },
            ];

            return (
              <>
                {/* ── Hero cover ── */}
                <div className="pd-hero">
                  {images[0] ? (
                    <img
                      className="pd-hero-img"
                      src={resolveImageUrl(images[0])}
                      alt=""
                    />
                  ) : (
                    <div className="pd-hero-fallback">
                      <FaBuilding size={40} />
                    </div>
                  )}
                  <div className="pd-hero-shade" />
                  <div className="pd-hero-pills">
                    <StatusPill tone={statusTone(statusOf(view))}>
                      {statusOf(view)}
                    </StatusPill>
                    {Number(view.is_verified) ? (
                      <StatusPill tone="green">
                        <FaCheck size={9} style={{ marginRight: 4 }} />
                        Verified
                      </StatusPill>
                    ) : null}
                    {Number(view.featured) ? (
                      <StatusPill tone="amber">Featured</StatusPill>
                    ) : null}
                    {Number(view.popular) ? (
                      <StatusPill tone="red">Popular</StatusPill>
                    ) : null}
                    <VerifyChips
                      superStatus={view.super_admin_status || "Pending"}
                      adminA={view.admin_a_status || "Pending"}
                      adminB={view.admin_b_status || "Pending"}
                    />
                  </div>
                  {images.length > 0 ? (
                    <div className="pd-hero-count">
                      <FaImages size={10} />
                      1 / {images.length}
                    </div>
                  ) : null}
                  <div className="pd-hero-bottom">
                    <div className="pd-hero-info">
                      <div className="pd-hero-title">
                        {view.property_title ||
                          view.title ||
                          "Untitled Property"}
                      </div>
                      <div className="pd-hero-loc">
                        <FaMapMarkerAlt size={11} />
                        {addressLine || "Location N/A"}
                      </div>
                    </div>
                    <div className="pd-hero-price">
                      <span className="pd-hero-amt">₹{fmtNum(price)}</span>
                      {psf > 0 ? (
                        <span className="pd-psf">₹{fmtNum(psf)} / sq.ft</span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* ── Thumbnail strip ── */}
                {images.length > 0 ? (
                  <div className="pd-thumbs">
                    {images.map((url, i) => (
                      <button
                        key={`th-${i}`}
                        type="button"
                        className={`pd-thumb ${i === 0 ? "on" : ""}`}
                        title={`View photo ${i + 1}`}
                        onClick={() => setLightbox({ list: images, index: i })}
                      >
                        <img src={resolveImageUrl(url)} alt="" />
                      </button>
                    ))}
                  </div>
                ) : null}

                {/* ── Loading skeleton ── */}
                {viewLoading ? (
                  <div className="pd-skel">
                    <div className="lp-skel-row">
                      <div className="lp-skel circle" />
                      <div style={{ flex: 1 }}>
                        <div className="lp-skel w60" />
                        <div className="lp-skel w40" style={{ marginTop: 8 }} />
                      </div>
                    </div>
                    <div className="lp-skel big" />
                  </div>
                ) : null}

                {/* ── Posted By (name + phone) ── */}
                <div className="pd-poster">
                  <div className="pd-poster-avatar">
                    {initialsOf(posterName)}
                  </div>
                  <div className="pd-poster-main">
                    <div className="pd-poster-name">
                      {posterName || "Unknown poster"}
                      <span
                        className={`pd-poster-badge ${String(
                          view.poster_type || ""
                        ).toLowerCase()}`}
                      >
                        {view.poster_type || "—"}
                      </span>
                    </div>
                    <div className="pd-poster-sub">
                      Listed {fmtDate(view.created_at)} ·{" "}
                      {view.property_for || "—"} ·{" "}
                      {view.property_type || "Property"}
                    </div>
                  </div>
                  <div className="pd-poster-actions">
                    <a
                      className="pd-call"
                      href={
                        view.poster_phone ? `tel:${view.poster_phone}` : undefined
                      }
                      onClick={(e) => {
                        if (!view.poster_phone) e.preventDefault();
                      }}
                    >
                      <span className="pd-call-ico">
                        <FaPhone size={12} />
                      </span>
                      <span className="pd-call-txt">
                        <em>Contact phone</em>
                        <strong>{view.poster_phone || "Not provided"}</strong>
                      </span>
                    </a>
                    <button
                      type="button"
                      className="pd-copy-btn"
                      title="Copy phone number"
                      onClick={() =>
                        copyText(view.poster_phone, "Phone number copied.")
                      }
                    >
                      <FaCopy size={13} />
                    </button>
                  </div>
                </div>

                {/* ── Overview ── */}
                <div className="pd-section">
                  <div className="pd-sec-head">
                    <span className="pd-sec-icon">
                      <FaRupeeSign />
                    </span>
                    <div className="pd-sec-meta">
                      <h3>Overview</h3>
                      <p>Valuation, reach &amp; listing flags</p>
                    </div>
                  </div>
                  <div className="pd-sec-body">
                    <div className="pd-stats">
                      <div className="pd-stat price">
                        <span className="pd-stat-k">Listed Price</span>
                        <span className="pd-stat-v">₹{fmtNum(price)}</span>
                        {psf > 0 ? (
                          <span className="pd-stat-s">
                            ₹{fmtNum(psf)} per sq.ft
                          </span>
                        ) : null}
                      </div>
                      <div className="pd-stat">
                        <span className="pd-stat-ico tone-blue">
                          <FaEye />
                        </span>
                        <span className="pd-stat-k">Views</span>
                        <span className="pd-stat-v">{view.view_count ?? 0}</span>
                      </div>
                      <div className="pd-stat">
                        <span className="pd-stat-ico tone-amber">
                          <FaStar />
                        </span>
                        <span className="pd-stat-k">Featured</span>
                        <span className="pd-stat-v">
                          {Number(view.featured)
                            ? `Yes · #${view.featured_order ?? 0}`
                            : "No"}
                        </span>
                      </div>
                      <div className="pd-stat">
                        <span className="pd-stat-ico tone-rose">
                          <FaFire />
                        </span>
                        <span className="pd-stat-k">Popular</span>
                        <span className="pd-stat-v">
                          {Number(view.popular)
                            ? `Yes · #${view.popular_order ?? 0}`
                            : "No"}
                        </span>
                      </div>
                    </div>
                    <div className="pd-facts">
                      <div className="pd-fact">
                        <span className="k">List For</span>
                        <span className="v">{view.property_for || "—"}</span>
                      </div>
                      <div className="pd-fact">
                        <span className="k">Property Type</span>
                        <span className="v">{view.property_type || "—"}</span>
                      </div>
                      <div className="pd-fact">
                        <span className="k">Category</span>
                        <span className="v">
                          {view.category_id != null && view.category_id !== ""
                            ? `#${view.category_id}`
                            : "—"}
                        </span>
                      </div>
                      <div className="pd-fact">
                        <span className="k">Area</span>
                        <span className="v">
                          {view.area
                            ? `${fmtNum(view.area)} ${view.area_unit || "sq.ft"}`
                            : "—"}
                        </span>
                      </div>
                      <div className="pd-fact">
                        <span className="k">Listed On</span>
                        <span className="v">{fmtDate(view.created_at)}</span>
                      </div>
                      <div className="pd-fact">
                        <span className="k">Last Updated</span>
                        <span className="v">{fmtDate(view.updated_at)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── Description ── */}
                <div className="pd-desc">
                  <div className="k">Description</div>
                  <p>{view.description || "No description provided."}</p>
                </div>

                {/* ── Specifications ── */}
                <div className="pd-section">
                  <div className="pd-sec-head">
                    <span className="pd-sec-icon green">
                      <FaBed />
                    </span>
                    <div className="pd-sec-meta">
                      <h3>Specifications</h3>
                      <p>Configuration &amp; property attributes</p>
                    </div>
                  </div>
                  <div className="pd-sec-body">
                    <div className="pd-specs">
                      {specs.map((s) => (
                        <div key={s.k} className="pd-spec">
                          <span className="pd-spec-ico">
                            <s.icon />
                          </span>
                          <span className="pd-spec-k">{s.k}</span>
                          <span className="pd-spec-v">{s.v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ── Location ── */}
                <div className="pd-section">
                  <div className="pd-sec-head">
                    <span className="pd-sec-icon amber">
                      <FaMapMarkerAlt />
                    </span>
                    <div className="pd-sec-meta">
                      <h3>Location</h3>
                      <p>Address &amp; directions</p>
                    </div>
                  </div>
                  <div className="pd-sec-body">
                    <div className="pd-loc">
                      <div className="pd-loc-addr">{fullAddress || "—"}</div>
                      <div className="pd-loc-meta">
                        {view.pincode ? `PIN ${view.pincode}` : "PIN —"}
                        {view.latitude && view.longitude
                          ? ` · ${view.latitude}, ${view.longitude}`
                          : ""}
                      </div>
                      {mapHref ? (
                        <a
                          className="lp-btn lp-btn-ghost sm"
                          href={mapHref}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <FaExternalLinkAlt size={11} />
                          Open in Google Maps
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* ── Floor Plans ── */}
                <div className="pd-section">
                  <div className="pd-sec-head">
                    <span className="pd-sec-icon rose">
                      <FaLayerGroup />
                    </span>
                    <div className="pd-sec-meta">
                      <h3>Floor Plans</h3>
                      <p>
                        {Array.isArray(view.floor_plans)
                          ? view.floor_plans.length
                          : view.floor_plan_url || view.floor_plan
                            ? 1
                            : 0}{" "}
                        uploaded
                      </p>
                    </div>
                  </div>
                  <div className="pd-sec-body">
                    {(() => {
                      const plans = Array.isArray(view.floor_plans)
                        ? view.floor_plans
                        : view.floor_plan_url
                          ? [view.floor_plan_url]
                          : view.floor_plan
                            ? [
                                `/uploads/property/floor-plans/${view.floor_plan}`,
                              ]
                            : [];
                      return plans.length > 0 ? (
                        <div className="pd-gal">
                          {plans.map((url, i) => (
                            <button
                              key={`fp-${i}`}
                              type="button"
                              className="pd-gal-btn plan"
                              title="View floor plan"
                              onClick={() =>
                                setLightbox({ list: plans, index: i })
                              }
                            >
                              <img src={resolveImageUrl(url)} alt="" />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="pd-gal-empty">
                          No floor plans uploaded.
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* ── Amenities ── */}
                <div className="pd-section">
                  <div className="pd-sec-head">
                    <span className="pd-sec-icon green">
                      <FaCheckCircle />
                    </span>
                    <div className="pd-sec-meta">
                      <h3>Amenities</h3>
                      <p>
                        {Array.isArray(view.amenities)
                          ? view.amenities.length
                          : 0}{" "}
                        selected
                      </p>
                    </div>
                  </div>
                  <div className="pd-sec-body">
                    {Array.isArray(view.amenities) &&
                    view.amenities.length > 0 ? (
                      <div className="pd-amen">
                        {view.amenities.map((a) => (
                          <span
                            key={a.id ?? a.amenity_id}
                            className="pd-amen-chip"
                          >
                            <FaCheck size={9} />
                            {a.amenity_name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="pd-gal-empty">
                        No amenities selected.
                      </div>
                    )}
                  </div>
                </div>

                {/* ── Verification ── */}
                <div className="pd-section">
                  <div className="pd-sec-head">
                    <span className="pd-sec-icon slate">
                      <FaShieldAlt />
                    </span>
                    <div className="pd-sec-meta">
                      <h3>Verification</h3>
                      <p>Multi-tier review trail</p>
                    </div>
                  </div>
                  <div className="pd-sec-body">
                    <div className="pd-verify">
                      <div className="pd-verify-row">
                        <span className="pd-verify-role">Super Admin</span>
                        <StatusPill
                          tone={statusTone(view.super_admin_status || "Pending")}
                        >
                          {view.super_admin_status || "Pending"}
                        </StatusPill>
                        <span className="pd-verify-note">
                          {view.super_admin_comment || "No comment recorded."}
                        </span>
                      </div>
                      <div className="pd-verify-row">
                        <span className="pd-verify-role">Admin A</span>
                        <StatusPill
                          tone={statusTone(view.admin_a_status || "Pending")}
                        >
                          {view.admin_a_status || "Pending"}
                        </StatusPill>
                        <span className="pd-verify-note">
                          {view.admin_a_comment || "No comment recorded."}
                        </span>
                      </div>
                      <div className="pd-verify-row">
                        <span className="pd-verify-role">Admin B</span>
                        <StatusPill
                          tone={statusTone(view.admin_b_status || "Pending")}
                        >
                          {view.admin_b_status || "Pending"}
                        </StatusPill>
                        <span className="pd-verify-note">
                          {view.admin_b_comment || "No comment recorded."}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
      </Modal>

      {/* ── Image lightbox ── */}
      {lightbox ? (
        <div className="pd-lb" onClick={() => setLightbox(null)}>
          <button
            type="button"
            className="pd-lb-x"
            aria-label="Close image viewer"
            onClick={() => setLightbox(null)}
          >
            <FaTimes />
          </button>
          <button
            type="button"
            className="pd-lb-nav prev"
            aria-label="Previous image"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox((l) =>
                l
                  ? {
                      ...l,
                      index: (l.index - 1 + l.list.length) % l.list.length,
                    }
                  : l
              );
            }}
          >
            <FaChevronLeft />
          </button>
          <img
            src={resolveImageUrl(lightbox.list[lightbox.index])}
            alt=""
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            className="pd-lb-nav next"
            aria-label="Next image"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox((l) =>
                l ? { ...l, index: (l.index + 1) % l.list.length } : l
              );
            }}
          >
            <FaChevronRight />
          </button>
          <div className="pd-lb-count" onClick={(e) => e.stopPropagation()}>
            {lightbox.index + 1} / {lightbox.list.length}
          </div>
        </div>
      ) : null}

      <PropertyEditModal
        open={!!editId}
        propertyId={editId}
        onClose={() => setEditId(null)}
        onSaved={() => {
          setLoading(true);
          loadData();
        }}
      />

      <Confirm
        open={!!delTarget}
        title="Delete this property?"
        message={
          delTarget
            ? `${propertyCode(delTarget.id)} — “${delTarget.property_title || delTarget.title || "Untitled Property"}” will be permanently removed from the inventory. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        danger
        busy={delBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDelTarget(null)}
      />
    </div>
  );
};

export default AllProperties;
