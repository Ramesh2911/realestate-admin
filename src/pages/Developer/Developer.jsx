import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaBuilding,
  FaHome,
  FaHardHat,
  FaEye,
  FaSyncAlt,
  FaDownload,
} from "react-icons/fa";
import { getDeveloperApi } from "../../services/auth.api";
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
  title: "No developers found",
  sub: "Try a different name, email or developer ID.",
};

const Developers = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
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
      const res = await getDeveloperApi(params);
      const data = res?.data?.data;
      if (data && Array.isArray(data.rows)) {
        setRows(data.rows);
        if (data.meta) setMeta(data.meta);
      } else {
        setRows(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      setError(err?.message || "Unable to load developers. Please try again.");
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

  const filtered = rows;

  const stats = useMemo(() => {
    if (meta) {
      const without = Math.max(0, meta.total - meta.withListings);
      return [
        { label: "Registered Developers", value: fmtNum(meta.total), icon: FaBuilding, tone: "blue" },
        { label: "Developed Units", value: fmtNum(meta.units), sub: "tracked on the platform", icon: FaHome, tone: "green" },
        { label: "With Projects", value: fmtNum(meta.withListings), sub: `${without} without listings`, icon: FaHardHat, tone: "slate" },
      ];
    }
    const units = rows.reduce(
      (acc, d) => acc + (parseInt(d.total_properties, 10) || 0),
      0
    );
    const withProjects = rows.filter(
      (d) => (parseInt(d.total_properties, 10) || 0) > 0
    ).length;
    return [
      { label: "Registered Developers", value: fmtNum(rows.length), icon: FaBuilding, tone: "blue" },
      { label: "Developed Units", value: fmtNum(units), sub: "tracked on the platform", icon: FaHome, tone: "green" },
      { label: "With Projects", value: fmtNum(withProjects), sub: `${rows.length - withProjects} without listings`, icon: FaHardHat, tone: "slate" },
    ];
  }, [meta, rows]);

  const columns = [
    {
      key: "id",
      label: "Developer ID",
      sortable: true,
      width: "120px",
      cell: (r) => <span className="lp-id">#DEV-{r.id}</span>,
    },
    {
      key: "full_name",
      label: "Developer",
      sortable: true,
      cell: (r) => (
        <div className="lp-user">
          <Avatar name={r.full_name} tone="mute" />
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
      label: "Projects",
      sortable: true,
      sortValue: (r) => parseInt(r.total_properties, 10) || 0,
      align: "right",
      cell: (r) => (
        <button
          type="button"
          className="lp-status tone-blue lp-link-chip"
          title={`View properties posted by ${r.full_name || `developer #${r.id}`}`}
          onClick={() => navigate(`/properties?owner=${r.id}`)}
        >
          <FaBuilding size={10} />
          {fmtNum(r.total_properties || 0)} projects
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
      const res = await getDeveloperApi(params);
      const data = res?.data?.data;
      const exportRows =
        data && Array.isArray(data.rows)
          ? data.rows
          : Array.isArray(data)
            ? data
            : [];
      downloadCsv(
        `developers-${new Date().toISOString().slice(0, 10)}.csv`,
        exportRows,
        [
          { label: "Developer ID", value: (r) => `DEV-${r.id}` },
          { label: "Name", value: (r) => r.full_name || "" },
          { label: "Email", value: (r) => r.email || "" },
          { label: "Phone", value: (r) => r.phone || "" },
          { label: "Projects", value: (r) => r.total_properties || 0 },
        ]
      );
    } catch {
      /* export failure surfaces via empty file guard in downloadCsv */
    }
  };

  return (
    <div className="lp-page">
      <ListHero
        eyebrow="Developer Network"
        sub="Developers and organizations delivering projects tracked across the marketplace."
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
        Developer <span className="lp-accent">Registry</span>
      </ListHero>

      <StatGrid stats={stats} />

      <Toolbar
        search={q}
        onSearch={onSearch}
        placeholder="Search by name, email or developer ID…"
      />

      <div className="lp-panel">
        <div className="lp-panel-head">
          <div>
            <div className="lp-panel-title">Developers</div>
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
        title="Developer Profile"
        sub="Directory record as reported by the platform."
      >
        {view && (
          <>
            <div className="lp-profile-hero">
              <Avatar name={view.full_name} tone="mute" lg />
              <div className="lp-profile-name">{view.full_name || "—"}</div>
              <div className="lp-profile-mail">{view.email || "No email on file"}</div>
            </div>
            <div className="lp-profile-grid">
              <div className="lp-info-card">
                <div className="k">Developer ID</div>
                <div className="v lp-mono">DEV-{view.id}</div>
              </div>
              <div className="lp-info-card">
                <div className="k">Phone</div>
                <div className="v">{view.phone || "Not provided"}</div>
              </div>
              <div className="lp-info-card">
                <div className="k">Developed Projects</div>
                <div className="v">{fmtNum(view.total_properties || 0)}</div>
              </div>
              <div className="lp-info-card">
                <div className="k">Record Type</div>
                <div className="v">Developer</div>
              </div>
            </div>
            <AccountPropertiesPeek userId={view.id} />
          </>
        )}
      </Modal>
    </div>
  );
};

export default Developers;
