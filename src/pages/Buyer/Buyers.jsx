import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaUsers,
  FaCheckCircle,
  FaEye,
  FaSyncAlt,
  FaDownload,
} from "react-icons/fa";
import { getBuyerApi } from "../../services/auth.api";
import {
  ListHero,
  StatGrid,
  Toolbar,
  ListTable,
  Pager,
  Modal,
  Avatar,
} from "../../components/ListUI";
import AccountPropertiesPeek from "../../components/AccountPropertiesPeek";
import { useDebounced, fmtNum, downloadCsv } from "../../utils/list";

const EMPTY = {
  title: "No buyers found",
  sub: "Try a different name, email or buyer ID.",
};

const Buyers = () => {
  const navigate = useNavigate();
  const [buyers, setBuyers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [view, setView] = useState(null);
  const dq = useDebounced(q, 300);

  const loadData = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const params = { page, limit: perPage };
      const term = dq.trim();
      if (term) params.search = term;
      const res = await getBuyerApi(params);
      const data = res?.data?.data;
      if (data && Array.isArray(data.rows)) {
        setBuyers(data.rows);
        if (data.meta) setMeta(data.meta);
      } else {
        setBuyers(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      setError(err?.message || "Unable to load buyers. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page, perPage, dq]);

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

  const filtered = buyers;

  const stats = useMemo(() => {
    if (meta) {
      const without = Math.max(0, meta.total - meta.withListings);
      return [
        { label: "Registered Buyers", value: fmtNum(meta.total), icon: FaUsers, tone: "blue" },
        { label: "Interested Assets", value: fmtNum(meta.units), sub: "total buyer interests", icon: FaCheckCircle, tone: "green" },
        { label: "Active Buyers", value: fmtNum(meta.withListings), sub: `${without} with no activity`, icon: FaUsers, tone: "slate" },
      ];
    }
    const interested = buyers.reduce(
      (acc, b) => acc + (parseInt(b.total_properties, 10) || 0),
      0
    );
    const active = buyers.filter(
      (b) => (parseInt(b.total_properties, 10) || 0) > 0
    ).length;
    return [
      { label: "Registered Buyers", value: fmtNum(buyers.length), icon: FaUsers, tone: "blue" },
      { label: "Interested Assets", value: fmtNum(interested), sub: "total buyer interests", icon: FaCheckCircle, tone: "green" },
      { label: "Active Buyers", value: fmtNum(active), sub: `${buyers.length - active} with no activity`, icon: FaUsers, tone: "slate" },
    ];
  }, [meta, buyers]);

  const columns = [
    {
      key: "id",
      label: "Buyer ID",
      sortable: true,
      width: "110px",
      cell: (r) => <span className="lp-id">#BUY-{r.id}</span>,
    },
    {
      key: "full_name",
      label: "Buyer",
      sortable: true,
      cell: (r) => (
        <div className="lp-user">
          <Avatar name={r.full_name} />
          <div style={{ minWidth: 0 }}>
            <div className="lp-user-name">{r.full_name || "—"}</div>
            <div className="lp-cell-sub">{r.email || "No email"}</div>
          </div>
        </div>
      ),
    },
    {
      key: "phone",
      label: "Phone",
      cell: (r) =>
        r.phone ? (
          <span className="lp-nowrap">{r.phone}</span>
        ) : (
          <span className="lp-muted">Not provided</span>
        ),
    },
    {
      key: "total_properties",
      label: "Interests",
      sortable: true,
      sortValue: (r) => parseInt(r.total_properties, 10) || 0,
      align: "right",
      cell: (r) => (
        <button
          type="button"
          className="lp-status tone-blue lp-link-chip"
          title={`View properties posted by ${r.full_name || `buyer #${r.id}`}`}
          onClick={() => navigate(`/properties?owner=${r.id}`)}
        >
          <FaCheckCircle size={10} />
          {fmtNum(r.total_properties || 0)} assets
        </button>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      cell: (r) => (
        <div className="lp-actions-cell">
          <button
            type="button"
            className="lp-icon-btn tone-blue"
            title="View profile"
            aria-label={`View ${r.full_name}`}
            onClick={() => setView(r)}
          >
            <FaEye />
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
      const res = await getBuyerApi(params);
      const data = res?.data?.data;
      const rows =
        data && Array.isArray(data.rows)
          ? data.rows
          : Array.isArray(data)
            ? data
            : [];
      downloadCsv(
        `buyers-${new Date().toISOString().slice(0, 10)}.csv`,
        rows,
        [
          { label: "Buyer ID", value: (r) => `BUY-${r.id}` },
          { label: "Name", value: (r) => r.full_name || "" },
          { label: "Email", value: (r) => r.email || "" },
          { label: "Phone", value: (r) => r.phone || "" },
          { label: "Interests", value: (r) => r.total_properties || 0 },
        ]
      );
    } catch {
      /* export failure surfaces via empty file guard in downloadCsv */
    }
  };

  return (
    <div className="lp-page">
      <ListHero
        eyebrow="Buyer Directory"
        sub="Registered buyers, their contact lines and asset interests across the platform."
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
          </>
        }
      >
        Buyer <span className="lp-accent">Directory</span>
      </ListHero>

      <StatGrid stats={stats} />

      <Toolbar
        search={q}
        onSearch={onSearch}
        placeholder="Search by name, email or buyer ID…"
      />

      <div className="lp-panel">
        <div className="lp-panel-head">
          <div>
            <div className="lp-panel-title">Buyers</div>
            <div className="lp-panel-sub">
              {loading
                ? "Loading…"
                : `${fmtNum(total)} records${q ? " matching search" : ""}`}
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
          initialSort={{ key: "full_name", dir: "asc" }}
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
        onClose={() => setView(null)}
        title="Buyer Profile"
        sub="Directory record as reported by the platform."
      >
        {view && (
          <>
            <div className="lp-profile-hero">
              <Avatar name={view.full_name} lg />
              <div className="lp-profile-name">{view.full_name || "—"}</div>
              <div className="lp-profile-mail">{view.email || "No email on file"}</div>
            </div>
            <div className="lp-profile-grid">
              <div className="lp-info-card">
                <div className="k">Buyer ID</div>
                <div className="v lp-mono">BUY-{view.id}</div>
              </div>
              <div className="lp-info-card">
                <div className="k">Phone</div>
                <div className="v">{view.phone || "Not provided"}</div>
              </div>
              <div className="lp-info-card">
                <div className="k">Interested Assets</div>
                <div className="v">{fmtNum(view.total_properties || 0)}</div>
              </div>
              <div className="lp-info-card">
                <div className="k">Record Type</div>
                <div className="v">Buyer</div>
              </div>
            </div>
            <AccountPropertiesPeek userId={view.id} />
          </>
        )}
      </Modal>
    </div>
  );
};

export default Buyers;
