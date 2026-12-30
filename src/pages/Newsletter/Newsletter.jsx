import { useState, useEffect, useMemo, useCallback } from "react";
import { FaEnvelope, FaSyncAlt, FaDownload, FaTrash, FaUsers } from "react-icons/fa";
import { toast } from "react-toastify";
import { getNewsletterApi, deleteNewsletterApi } from "../../services/auth.api";
import {
  ListHero,
  StatGrid,
  Toolbar,
  ListTable,
  Pager,
  Confirm,
  StatusPill,
  Avatar,
} from "../../components/ListUI";
import { useDebounced, fmtNum, downloadCsv, fmtWhen } from "../../utils/list";

const EMPTY = {
  title: "No subscribers yet",
  sub: "Emails captured from the website footer newsletter form will appear here.",
};

const isFooter = (s) => String(s?.source || "website").toLowerCase() === "footer";

const Newsletter = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [delTarget, setDelTarget] = useState(null);
  const [delBusy, setDelBusy] = useState(false);
  const dq = useDebounced(q, 300);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const res = await getNewsletterApi();
      const data = res?.data?.data || res || [];
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || "Unable to load subscribers. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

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

  const filtered = useMemo(() => {
    const s = dq.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) =>
      [r.email, r.source, fmtWhen(r.created_at)]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(s))
    );
  }, [rows, dq]);

  const stats = useMemo(() => {
    const within = (days) =>
      rows.filter((l) => {
        const t = new Date(l.created_at || 0).getTime();
        return Number.isFinite(t) && Date.now() - t < days * 86400000;
      }).length;
    return [
      { label: "Total Subscribers", value: fmtNum(rows.length), icon: FaEnvelope, tone: "green" },
      { label: "Last 7 Days", value: fmtNum(within(7)), sub: "recent signups", icon: FaUsers, tone: "blue" },
      {
        label: "Footer Form",
        value: fmtNum(rows.filter(isFooter).length),
        sub: "footer newsletter bar",
        icon: FaEnvelope,
        tone: "slate",
      },
    ];
  }, [rows]);

  const confirmDelete = async () => {
    if (!delTarget) return;
    setDelBusy(true);
    try {
      await deleteNewsletterApi(delTarget.id);
      toast.success("Subscriber removed.");
      setDelTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete subscriber.");
    } finally {
      setDelBusy(false);
    }
  };

  const columns = [
    {
      key: "email",
      label: "Email",
      sortable: true,
      cell: (r) => (
        <div className="lp-user">
          <Avatar name={String(r.email || "?").split("@")[0]} />
          <div style={{ minWidth: 0 }}>
            <div className="lp-user-name">{r.email || "—"}</div>
            <div className="lp-cell-sub">{isFooter(r) ? "Footer form" : "Popup / in-page"}</div>
          </div>
        </div>
      ),
    },
    {
      key: "source",
      label: "Source",
      sortable: true,
      width: "130px",
      cell: (r) => (
        <StatusPill tone={isFooter(r) ? "amber" : "green"}>
          {isFooter(r) ? "FOOTER" : "POPUP"}
        </StatusPill>
      ),
    },
    {
      key: "created_at",
      label: "Subscribed On",
      sortable: true,
      sortValue: (r) => new Date(r.created_at || 0).getTime() || 0,
      width: "140px",
      cell: (r) => <span className="lp-muted">{fmtWhen(r.created_at)}</span>,
    },
    {
      key: "actions",
      label: "Actions",
      align: "center",
      width: "90px",
      cell: (r) => (
        <div className="lp-actions-cell">
          <button
            type="button"
            className="lp-icon-btn tone-red"
            title="Remove subscriber"
            aria-label={`Remove subscriber ${r.id}`}
            onClick={() => setDelTarget(r)}
          >
            <FaTrash />
          </button>
        </div>
      ),
    },
  ];

  const pages = Math.max(1, Math.ceil(filtered.length / perPage));
  const cur = Math.min(page, pages);
  const slice = filtered.slice((cur - 1) * perPage, cur * perPage);

  const exportCsv = () => {
    downloadCsv(
      `newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`,
      filtered,
      [
        { label: "Email", value: (r) => r.email || "" },
        { label: "Source", value: (r) => r.source || "" },
        { label: "Subscribed On", value: (r) => r.created_at || "" },
      ]
    );
  };

  return (
    <div className="lp-page">
      <ListHero
        eyebrow="Newsletter"
        sub="Emails captured from the website footer newsletter form and lead popup."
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
        Newsletter <span className="lp-accent">Subscribers</span>
      </ListHero>

      <StatGrid stats={stats} />

      <Toolbar
        search={q}
        onSearch={onSearch}
        placeholder="Search by email or source…"
        side={
          !loading && !error && (
            <span className="ln-count">
              {fmtNum(filtered.length)} of {fmtNum(rows.length)} subscribers
            </span>
          )
        }
      />

      <div className="lp-panel">
        <div className="lp-panel-head">
          <div>
            <div className="lp-panel-title">Subscribers</div>
            <div className="lp-panel-sub">
              {loading
                ? "Loading…"
                : `${fmtNum(filtered.length)} of ${fmtNum(rows.length)} records`}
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
          initialSort={{ key: "created_at", dir: "desc" }}
        />

        {!loading && !error && filtered.length > 0 && (
          <Pager
            total={filtered.length}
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

      <Confirm
        open={!!delTarget}
        title="Remove this subscriber?"
        message={
          delTarget
            ? `${delTarget.email || "This email"} will be removed from the newsletter list. This cannot be undone.`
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

export default Newsletter;
