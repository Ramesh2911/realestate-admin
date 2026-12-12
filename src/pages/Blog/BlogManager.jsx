import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "react-toastify";
import {
  FaNewspaper,
  FaCheckCircle,
  FaPen,
  FaSyncAlt,
  FaPlus,
  FaEdit,
  FaTrash,
  FaImage,
  FaCloudUploadAlt,
  FaTimes,
} from "react-icons/fa";
import {
  getBlogPostsApi,
  createBlogPostApi,
  updateBlogPostApi,
  updateBlogPostJsonApi,
  deleteBlogPostApi,
} from "../../services/auth.api";
import {
  ListHero,
  StatGrid,
  Toolbar,
  ListTable,
  Pager,
  Modal,
  Confirm,
  StatusPill,
} from "../../components/ListUI";
import { useDebounced, fmtNum, fmtWhen } from "../../utils/list";
import "./Blog.css";

const EMPTY = {
  title: "No blog posts found",
  sub: "Create your first blog post — it will appear in the website home page blog section.",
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

const emptyForm = {
  title: "",
  tag: "",
  post_date: "",
  excerpt: "",
  image_url: "",
  status: 1,
};

const toDateInput = (v) => {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const fmtDate = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

const BlogManager = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [formOpen, setFormOpen] = useState(false);
  const [formId, setFormId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formBusy, setFormBusy] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const [delTarget, setDelTarget] = useState(null);
  const [delBusy, setDelBusy] = useState(false);
  const dq = useDebounced(q, 300);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const res = await getBlogPostsApi();
      const data = res?.data?.data || [];
      setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || "Unable to load blog posts. Please try again.");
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

  const setF = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const resetImageState = () => {
    setImageFile(null);
    setImagePreview("");
  };

  const openCreate = () => {
    setFormId(null);
    setForm({ ...emptyForm, post_date: toDateInput(new Date()) });
    resetImageState();
    setFormOpen(true);
  };

  const openEdit = (r) => {
    setFormId(r.id);
    setForm({
      title: r.title || "",
      tag: r.tag || "",
      post_date: toDateInput(r.post_date),
      excerpt: r.excerpt || "",
      image_url: r.image_url || "",
      status: Number(r.status) === 1 ? 1 : 0,
    });
    resetImageState();
    setFormOpen(true);
  };

  const onImageFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setImageFile(f);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(URL.createObjectURL(f));
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (!f || !f.type.startsWith("image/")) {
      toast.error("Please drop an image file (JPG, PNG or WebP).");
      return;
    }
    setImageFile(f);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(URL.createObjectURL(f));
  };

  const clearImageFile = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview("");
  };

  const saveForm = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error("Title is required.");
      return;
    }
    setFormBusy(true);
    try {
      const payload = {
        title: form.title.trim(),
        tag: form.tag.trim(),
        post_date: form.post_date || "",
        excerpt: form.excerpt.trim(),
        status: String(form.status),
        image_url: form.image_url.trim(),
      };

      if (formId) {
        if (imageFile) {
          const fd = new FormData();
          Object.entries(payload).forEach(([k, v]) => fd.append(k, v));
          fd.append("blog_image", imageFile);
          await updateBlogPostApi(formId, fd);
        } else {
          await updateBlogPostJsonApi(formId, payload);
        }
        toast.success("Blog post updated.");
      } else {
        const fd = new FormData();
        Object.entries(payload).forEach(([k, v]) => fd.append(k, v));
        if (imageFile) fd.append("blog_image", imageFile);
        await createBlogPostApi(fd);
        toast.success("Blog post created.");
      }
      setFormOpen(false);
      clearImageFile();
      await loadData();
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to save blog post."
      );
    } finally {
      setFormBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!delTarget) return;
    setDelBusy(true);
    try {
      await deleteBlogPostApi(delTarget.id);
      setDelTarget(null);
      toast.success("Blog post deleted.");
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete blog post.");
    } finally {
      setDelBusy(false);
    }
  };

  const filtered = useMemo(() => {
    const s = dq.trim().toLowerCase();
    if (!s) return posts;
    return posts.filter((r) =>
      [r.title, r.tag, r.slug, r.excerpt]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(s))
    );
  }, [posts, dq]);

  const pages = Math.max(1, Math.ceil(filtered.length / perPage));
  const cur = Math.min(page, pages);
  const slice = filtered.slice((cur - 1) * perPage, cur * perPage);

  const stats = useMemo(() => {
    const published = posts.filter((r) => Number(r.status) === 1).length;
    const tags = new Set(posts.map((r) => r.tag).filter(Boolean)).size;
    return [
      { label: "Total Posts", value: fmtNum(posts.length), icon: FaNewspaper, tone: "blue" },
      { label: "Published", value: fmtNum(published), sub: `${posts.length - published} drafts`, icon: FaCheckCircle, tone: "green" },
      { label: "Categories", value: fmtNum(tags), sub: "unique tags", icon: FaPen, tone: "amber" },
    ];
  }, [posts]);

  const columns = [
    {
      key: "title",
      label: "Post",
      sortable: true,
      cell: (r) => (
        <div style={{ minWidth: 0 }}>
          <div className="lp-user-name" title={r.title}>
            {r.title || "—"}
          </div>
          <div className="lp-cell-sub" title={r.excerpt || ""}>
            {r.excerpt || "No excerpt"}
          </div>
        </div>
      ),
    },
    {
      key: "tag",
      label: "Tag",
      sortable: true,
      width: "130px",
      cell: (r) => (r.tag ? <span className="lp-kw">{r.tag}</span> : <span className="lp-muted">—</span>),
    },
    {
      key: "post_date",
      label: "Date",
      sortable: true,
      sortValue: (r) => new Date(r.post_date || 0).getTime() || 0,
      width: "120px",
      cell: (r) => <span className="lp-muted">{fmtDate(r.post_date)}</span>,
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      sortValue: (r) => (Number(r.status) === 1 ? "Published" : "Draft"),
      width: "115px",
      cell: (r) =>
        Number(r.status) === 1 ? (
          <StatusPill tone="green">Published</StatusPill>
        ) : (
          <StatusPill tone="amber">Draft</StatusPill>
        ),
    },
    {
      key: "updated_at",
      label: "Updated",
      sortable: true,
      sortValue: (r) => new Date(r.updated_at || r.created_at || 0).getTime() || 0,
      width: "105px",
      cell: (r) => <span className="lp-muted">{fmtWhen(r.updated_at || r.created_at)}</span>,
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      cell: (r) => (
        <div className="lp-actions-cell">
          <button
            type="button"
            className="lp-icon-btn tone-blue"
            title="Edit post"
            aria-label={`Edit blog post ${r.id}`}
            onClick={() => openEdit(r)}
          >
            <FaEdit />
          </button>
          <button
            type="button"
            className="lp-icon-btn tone-red"
            title="Delete post"
            aria-label={`Delete blog post ${r.id}`}
            onClick={() => setDelTarget(r)}
          >
            <FaTrash />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="lp-page">
      <ListHero
        eyebrow="Website Content"
        sub="Blog posts shown in the website home page blog section."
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
            <button type="button" className="lp-btn lp-btn-primary" onClick={openCreate}>
              <FaPlus size={12} />
              New Post
            </button>
          </>
        }
      >
        Blog <span className="lp-accent">Posts</span>
      </ListHero>

      <StatGrid stats={stats} />

      <Toolbar
        search={q}
        onSearch={(v) => { setQ(v); setPage(1); }}
        placeholder="Search title, tag or excerpt…"
      />

      <div className="lp-panel">
        <div className="lp-panel-head">
          <div>
            <div className="lp-panel-title">All Posts</div>
            <div className="lp-panel-sub">
              {loading ? "Loading…" : `${fmtNum(filtered.length)} of ${fmtNum(posts.length)} posts`}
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
          initialSort={{ key: "post_date", dir: "desc" }}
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

      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          clearImageFile();
        }}
        size="lg"
        title={formId ? "Edit Blog Post" : "New Blog Post"}
        sub={
          formId
            ? `Post #${formId} · changes reflect on the website immediately`
            : "Title, tag, date, excerpt and cover image for the home page card."
        }
        footer={
          <>
            <button
              type="button"
              className="lp-btn lp-btn-ghost"
              onClick={() => {
                setFormOpen(false);
                clearImageFile();
              }}
              disabled={formBusy}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="blog-form"
              className="lp-btn lp-btn-primary"
              disabled={formBusy}
            >
              {formBusy && <span className="lp-spin" style={{ display: "inline-flex" }} />}
              {formId ? "Save changes" : "Create post"}
            </button>
          </>
        }
      >
        <form id="blog-form" className="lp-form-grid" onSubmit={saveForm}>
          <div className="lp-field full">
            <label htmlFor="bl-title">Title *</label>
            <input
              id="bl-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => setF("title", e.target.value)}
              placeholder="e.g. 10 Things You Must Know Before Buying a Home"
            />
          </div>
          <div className="lp-field">
            <label htmlFor="bl-tag">Tag</label>
            <input
              id="bl-tag"
              type="text"
              value={form.tag}
              onChange={(e) => setF("tag", e.target.value)}
              placeholder="e.g. Home Buying"
            />
          </div>
          <div className="lp-field">
            <label htmlFor="bl-date">Publish Date</label>
            <input
              id="bl-date"
              type="date"
              value={form.post_date}
              onChange={(e) => setF("post_date", e.target.value)}
            />
          </div>
          <div className="lp-field full">
            <label htmlFor="bl-excerpt">Excerpt</label>
            <textarea
              id="bl-excerpt"
              rows={3}
              value={form.excerpt}
              onChange={(e) => setF("excerpt", e.target.value)}
              placeholder="Short summary shown on the blog card…"
            />
          </div>
          <div className="lp-field full">
            <label>Cover Image</label>
            <div
              className={`bl-uploader ${dragging ? "dragging" : ""} ${
                imagePreview || form.image_url ? "has-file" : ""
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
            >
              {imagePreview || form.image_url ? (
                <div className="bl-preview">
                  <img
                    src={imagePreview || resolveImageUrl(form.image_url)}
                    alt="Cover preview"
                  />
                  <div className="bl-preview-bar">
                    <div className="bl-preview-meta">
                      <span className="bl-preview-name">
                        {imageFile ? imageFile.name : "Current cover image"}
                      </span>
                      <span className="bl-preview-size">
                        {imageFile
                          ? `${(imageFile.size / 1024 / 1024).toFixed(2)} MB`
                          : "Home page blog card"}
                      </span>
                    </div>
                    <div className="bl-preview-actions">
                      <label className="bl-chip-btn">
                        <FaImage size={11} />
                        {imageFile ? "Replace" : "Change"}
                        <input
                          id="bl-image"
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={onImageFile}
                        />
                      </label>
                      <button
                        type="button"
                        className="bl-chip-btn danger"
                        onClick={() => {
                          clearImageFile();
                          setF("image_url", "");
                        }}
                        disabled={formBusy}
                        aria-label="Remove image"
                      >
                        <FaTimes size={11} />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <label className="bl-drop">
                  <span className="bl-drop-ic">
                    <FaCloudUploadAlt size={22} />
                  </span>
                  <span className="bl-drop-title">
                    Drop your cover image here <em>or click to browse</em>
                  </span>
                  <span className="bl-drop-sub">
                    JPG, PNG or WebP · 1200 × 630 recommended · used on the home
                    page blog card
                  </span>
                  <input
                    id="bl-image"
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={onImageFile}
                  />
                </label>
              )}
            </div>
          </div>
          <div className="lp-field">
            <label htmlFor="bl-status">Status</label>
            <select
              id="bl-status"
              value={form.status}
              onChange={(e) => setF("status", Number(e.target.value))}
            >
              <option value={1}>Published</option>
              <option value={0}>Draft</option>
            </select>
          </div>
        </form>
      </Modal>

      <Confirm
        open={!!delTarget}
        title="Delete this blog post?"
        message={delTarget ? `“${delTarget.title}” will be permanently removed from the website.` : ""}
        confirmLabel="Delete"
        danger
        busy={delBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDelTarget(null)}
      />
    </div>
  );
};

export default BlogManager;
