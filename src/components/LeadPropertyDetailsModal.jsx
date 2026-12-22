import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { propertyCode } from "../utils/propertyCode";
import {
  FaBuilding,
  FaCheckCircle,
  FaRupeeSign,
  FaMapMarkerAlt,
  FaEye,
  FaCheck,
  FaTimes,
  FaStar,
  FaPhone,
  FaCopy,
  FaEnvelope,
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
  FaExternalLinkAlt,
  FaChevronLeft,
  FaChevronRight,
  FaComments,
  FaSyncAlt,
  FaUser,
  FaTag,
  FaHome,
  FaRulerCombined,
  FaEllipsisH,
} from "react-icons/fa";
import {
  getPropertyByIdApi,
  getPropertyInquiriesApi,
  getCategoriesApi,
  updateInquiryStatusApi,
} from "../services/auth.api";
import { Modal, StatusPill } from "./ListUI";
import { fmtNum, fmtWhen } from "../utils/list";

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

const statusTone = (s) => {
  if (s === "Approved") return "green";
  if (s === "Rejected") return "red";
  return "amber";
};

const enqTone = (s) => {
  if (s === "Converted") return "green";
  if (s === "Lost") return "red";
  if (s === "Contacted") return "amber";
  return "blue";
};

const ENQ_STATUSES = ["New", "Contacted", "Converted", "Lost"];

const initialsOf = (name) => {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return parts
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
};

const copyText = async (text, okMsg) => {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(String(text));
    toast.success(okMsg);
  } catch {
    toast.error("Could not copy to clipboard.");
  }
};

const LeadPropertyDetailsModal = ({ open, propertyId, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [inquiries, setInquiries] = useState([]);
  const [catMap, setCatMap] = useState({});
  const [lightbox, setLightbox] = useState(null);
  const [enqTab, setEnqTab] = useState("All");
  const [menuId, setMenuId] = useState(null);

  useEffect(() => {
    if (!open || !propertyId) {
      setData(null);
      setInquiries([]);
      setCatMap({});
      setLightbox(null);
      setEnqTab("All");
      setMenuId(null);
      return;
    }
    let alive = true;
    (async () => {
      setLoading(true);
      setError(null);
      setLightbox(null);
      setEnqTab("All");
      setMenuId(null);
      try {
        const [pRes, iRes, cRes] = await Promise.all([
          getPropertyByIdApi(propertyId),
          getPropertyInquiriesApi(propertyId).catch(() => null),
          getCategoriesApi().catch(() => null),
        ]);
        if (!alive) return;
        setData(pRes.data?.data || pRes.data || null);
        const inq = iRes?.data?.data || iRes?.data || [];
        setInquiries(Array.isArray(inq) ? inq : []);
        const cats = cRes?.data?.data || cRes?.data || [];
        if (Array.isArray(cats)) {
          const m = {};
          cats.forEach((c) => {
            m[c.id] = c.category_name;
          });
          setCatMap(m);
        }
      } catch (err) {
        if (alive) {
          setError(
            err?.response?.data?.message || "Unable to load property details."
          );
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [open, propertyId]);

  const images = Array.isArray(data?.images) ? data.images : [];
  const price = Number(String(data?.price ?? "").replace(/[^0-9.]/g, "")) || 0;
  const area = Number(data?.area) || 0;
  const psf = area > 0 ? Math.round(price / area) : 0;
  const addressLine = [data?.address, data?.city, data?.state, data?.pincode]
    .filter(Boolean)
    .join(", ");
  const fullAddress = [data?.address, data?.city, data?.state, data?.country]
    .filter(Boolean)
    .join(", ");
  const mapHref =
    data?.latitude && data?.longitude
      ? `https://www.google.com/maps/search/?api=1&query=${data.latitude},${data.longitude}`
      : addressLine
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressLine)}`
        : null;
  const posterName = String(data?.poster_name || "").trim();
  const categoryName =
    data?.category_id != null && data?.category_id !== ""
      ? catMap[data.category_id] || `#${data.category_id}`
      : "—";
  const configText = [
    data?.bedroom ? `${data.bedroom} bed` : null,
    data?.bathroom ? `${data.bathroom} bath` : null,
    data?.balcony ? `${data.balcony} balcony` : null,
    data?.parking ? `${data.parking} parking` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const specs = [
    { icon: FaBed, k: "Bedrooms", v: data?.bedroom || "—" },
    { icon: FaBath, k: "Bathrooms", v: data?.bathroom || "—" },
    { icon: FaDoorOpen, k: "Balconies", v: data?.balcony || "—" },
    { icon: FaCar, k: "Parking", v: data?.parking || "—" },
    { icon: FaCouch, k: "Furnishing", v: data?.furnishing || "—" },
    { icon: FaKey, k: "Ownership", v: data?.ownership || "—" },
    {
      icon: FaHardHat,
      k: "Construction",
      v: data?.construction_status || "—",
    },
    {
      icon: FaCalendarAlt,
      k: "Possession",
      v: fmtDate(data?.possession_date),
    },
  ];
  const plans = Array.isArray(data?.floor_plans)
    ? data.floor_plans
    : data?.floor_plan
      ? [`/uploads/property/floor-plans/${data.floor_plan}`]
      : [];

  const infoTiles = [
    {
      icon: FaUser,
      k: "Posted By",
      v: posterName || "Unknown",
      sub: data?.poster_type || null,
      mail: data?.poster_email || null,
    },
    {
      icon: FaPhone,
      k: "Contact Phone",
      v: data?.poster_phone || "Not provided",
      tel: data?.poster_phone || null,
      copy: data?.poster_phone || null,
    },
    { icon: FaTag, k: "List For", v: data?.property_for || "—" },
    { icon: FaHome, k: "Property Type", v: data?.property_type || "—" },
    { icon: FaLayerGroup, k: "Category", v: categoryName },
    {
      icon: FaRulerCombined,
      k: "Area",
      v: data?.area
        ? `${fmtNum(data.area)} ${data.area_unit || "sq.ft"}`
        : "—",
    },
    { icon: FaBed, k: "Configuration", v: configText || "—" },
    { icon: FaCouch, k: "Furnishing", v: data?.furnishing || "—" },
  ];

  const enqCounts = { All: inquiries.length };
  ENQ_STATUSES.forEach((s) => {
    enqCounts[s] = inquiries.filter((q) => (q.status || "New") === s).length;
  });
  const visibleInquiries =
    enqTab === "All"
      ? inquiries
      : inquiries.filter((q) => (q.status || "New") === enqTab);

  const changeStatus = async (q, status) => {
    setMenuId(null);
    if ((q.status || "New") === status) return;
    try {
      await updateInquiryStatusApi(q.id, status);
      setInquiries((list) =>
        list.map((x) => (x.id === q.id ? { ...x, status } : x))
      );
      toast.success(`Inquiry marked as ${status}.`);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not update status.");
    }
  };

  return (
    <>
      <Modal
        open={!!open}
        onClose={onClose}
        size="wide"
        title="Property Details"
        sub={
          data
            ? `Listing ${propertyCode(data.id)}`
            : propertyId
              ? `Listing ${propertyCode(propertyId)}`
              : ""
        }
      >
        {loading ? (
          <div className="lp-state">
            <div className="lp-state-icon">
              <FaSyncAlt className="lp-spin" />
            </div>
            <h3>Loading property…</h3>
          </div>
        ) : error ? (
          <div className="lp-state error">
            <h3>Unable to load property</h3>
            <p>{error}</p>
          </div>
        ) : data ? (
          <div className="pd2">
            {/* ══════════ LEFT COLUMN ══════════ */}
            <div className="pd2-left">
              {/* ── Hero row: info + image ── */}
              <div className="pd2-hero">
                <div className="pd2-hero-info">
                  <h2 className="pd2-title">
                    {data.property_title || "Untitled Property"}
                  </h2>
                  <div className="pd2-loc">
                    <FaMapMarkerAlt size={11} />
                    {addressLine || "Location N/A"}
                  </div>
                  <div className="pd2-pills">
                    <StatusPill tone={statusTone(data.property_status)}>
                      {data.property_status || "Pending"}
                    </StatusPill>
                    {data.property_status === "Approved" ? (
                      <StatusPill tone="green">
                        <FaCheck size={9} style={{ marginRight: 4 }} />
                        Verified
                      </StatusPill>
                    ) : null}
                    {Number(data.featured) ? (
                      <StatusPill tone="amber">Featured</StatusPill>
                    ) : null}
                    {Number(data.popular) ? (
                      <StatusPill tone="red">Popular</StatusPill>
                    ) : null}
                  </div>
                  <div className="pd2-price">
                    <span className="pd2-price-amt">₹{fmtNum(price)}</span>
                    {psf > 0 ? (
                      <span className="pd2-psf">₹{fmtNum(psf)} / sq.ft</span>
                    ) : null}
                  </div>
                </div>
                <button
                  type="button"
                  className="pd2-hero-img"
                  title="View photo"
                  onClick={() =>
                    images.length
                      ? setLightbox({ list: images, index: 0 })
                      : undefined
                  }
                >
                  {images[0] ? (
                    <img src={resolveImageUrl(images[0])} alt="" />
                  ) : (
                    <span className="pd2-hero-fallback">
                      <FaBuilding size={34} />
                    </span>
                  )}
                  {images.length > 1 ? (
                    <span className="pd2-hero-count">
                      <FaImages size={9} /> {images.length} photos
                    </span>
                  ) : null}
                </button>
              </div>

              {/* ── Thumbnail strip ── */}
              {images.length > 1 ? (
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

              {/* ── Property Information ── */}
              <div className="pd2-card">
                <div className="pd2-card-head">
                  <span className="pd2-card-ic">
                    <FaBuilding />
                  </span>
                  Property Information
                </div>
                <div className="pd2-grid">
                  {infoTiles.map((t) => (
                    <div key={t.k} className="pd2-tile">
                      <span className="pd2-tile-ic">
                        <t.icon />
                      </span>
                      <div className="pd2-tile-main">
                        <span className="pd2-tile-k">{t.k}</span>
                        <span className="pd2-tile-v">
                          {t.tel ? (
                            <a href={`tel:${t.tel}`}>{t.v}</a>
                          ) : t.mail ? (
                            <a
                              className="pd2-tile-mail"
                              href={`mailto:${t.mail}`}
                              title="Email poster"
                            >
                              <FaEnvelope size={10} />
                              {t.mail}
                            </a>
                          ) : (
                            t.v
                          )}
                          {t.sub ? (
                            <em className="pd2-tile-sub">{t.sub}</em>
                          ) : null}
                        </span>
                        {t.copy ? (
                          <button
                            type="button"
                            className="pd2-tile-copy"
                            title="Copy phone number"
                            onClick={() =>
                              copyText(t.copy, "Phone number copied.")
                            }
                          >
                            <FaCopy size={10} />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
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
                      <span className="pd-stat-v">{data.view_count ?? 0}</span>
                    </div>
                    <div className="pd-stat">
                      <span className="pd-stat-ico tone-amber">
                        <FaStar />
                      </span>
                      <span className="pd-stat-k">Featured</span>
                      <span className="pd-stat-v">
                        {Number(data.featured)
                          ? `Yes · #${data.featured_order ?? 0}`
                          : "No"}
                      </span>
                    </div>
                    <div className="pd-stat">
                      <span className="pd-stat-ico tone-rose">
                        <FaFire />
                      </span>
                      <span className="pd-stat-k">Popular</span>
                      <span className="pd-stat-v">
                        {Number(data.popular)
                          ? `Yes · #${data.popular_order ?? 0}`
                          : "No"}
                      </span>
                    </div>
                  </div>
                  <div className="pd-facts">
                    <div className="pd-fact">
                      <span className="k">Listed On</span>
                      <span className="v">{fmtDate(data.created_at)}</span>
                    </div>
                    <div className="pd-fact">
                      <span className="k">Last Updated</span>
                      <span className="v">{fmtDate(data.updated_at)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Description ── */}
              <div className="pd-desc">
                <div className="k">Description</div>
                <p>{data.description || "No description provided."}</p>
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
                      {data.pincode ? `PIN ${data.pincode}` : "PIN —"}
                      {data.latitude && data.longitude
                        ? ` · ${data.latitude}, ${data.longitude}`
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
                    <p>{plans.length} uploaded</p>
                  </div>
                </div>
                <div className="pd-sec-body">
                  {plans.length > 0 ? (
                    <div className="pd-gal">
                      {plans.map((url, i) => (
                        <button
                          key={`fp-${i}`}
                          type="button"
                          className="pd-gal-btn plan"
                          title="View floor plan"
                          onClick={() => setLightbox({ list: plans, index: i })}
                        >
                          <img src={resolveImageUrl(url)} alt="" />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="pd-gal-empty">
                      No floor plans uploaded.
                    </div>
                  )}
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
                      {Array.isArray(data.amenities) ? data.amenities.length : 0}{" "}
                      selected
                    </p>
                  </div>
                </div>
                <div className="pd-sec-body">
                  {Array.isArray(data.amenities) && data.amenities.length > 0 ? (
                    <div className="pd-amen">
                      {data.amenities.map((a) => (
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
                    <div className="pd-gal-empty">No amenities selected.</div>
                  )}
                </div>
              </div>
            </div>

            {/* ══════════ RIGHT COLUMN — INQUIRIES ══════════ */}
            <div className="pd2-right">
              <div className="pd2-inq-head">
                <span className="pd2-inq-ic">
                  <FaComments />
                </span>
                <div className="pd2-inq-titles">
                  <h3>Property Inquiries</h3>
                  <p>Inquiries for {propertyCode(data.id)} only</p>
                </div>
                <span className="pd2-inq-badge">
                  {inquiries.length} Inquir{inquiries.length === 1 ? "y" : "ies"}
                </span>
              </div>

              <div className="pd2-tabs">
                {["All", ...ENQ_STATUSES].map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`pd2-tab ${enqTab === t ? "on" : ""}`}
                    onClick={() => {
                      setEnqTab(t);
                      setMenuId(null);
                    }}
                  >
                    {t} <span>({enqCounts[t] ?? 0})</span>
                  </button>
                ))}
              </div>

              {visibleInquiries.length > 0 ? (
                <div className="pd2-inq-list">
                  {visibleInquiries.map((q) => {
                    const st = q.status || "New";
                    return (
                      <div key={q.id} className="pd2-inq-row">
                        <div className="pd2-inq-avatar">
                          {q.buyer_profile_image ? (
                            <img
                              src={resolveImageUrl(`/uploads/profile/${q.buyer_profile_image}`)}
                              alt=""
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            initialsOf(q.name)
                          )}
                        </div>
                        <div className="pd2-inq-main">
                          <div className="pd2-inq-name">
                            {q.name || "Guest buyer"}
                          </div>
                          {q.phone ? (
                            <a
                              className="pd2-inq-phone"
                              href={`tel:${q.phone}`}
                              title="Call"
                            >
                              <FaPhone size={9} />
                              {q.phone}
                            </a>
                          ) : (
                            <span className="pd2-inq-phone off">No phone</span>
                          )}
                          {q.email ? (
                            <a
                              className="pd2-inq-phone"
                              href={`mailto:${q.email}`}
                              title="Email"
                            >
                              <FaEnvelope size={9} />
                              {q.email}
                            </a>
                          ) : null}
                          {q.message ? (
                            <div
                              className="pd2-inq-msg"
                              title={q.message}
                            >
                              {q.message}
                            </div>
                          ) : null}
                        </div>
                        <div className="pd2-inq-side">
                          <span className="pd2-inq-when">
                            {fmtWhen(q.created_at)}
                          </span>
                          <StatusPill tone={enqTone(st)}>{st}</StatusPill>
                          <button
                            type="button"
                            className="pd2-inq-menu-btn"
                            title="Change status"
                            aria-label="Change inquiry status"
                            onClick={() =>
                              setMenuId(menuId === q.id ? null : q.id)
                            }
                          >
                            <FaEllipsisH size={11} />
                          </button>
                          {menuId === q.id ? (
                            <>
                              <button
                                type="button"
                                className="pd2-menu-backdrop"
                                aria-label="Close menu"
                                onClick={() => setMenuId(null)}
                              />
                              <div className="pd2-menu">
                                <div className="pd2-menu-label">
                                  Mark as
                                </div>
                                {ENQ_STATUSES.map((s) => (
                                  <button
                                    key={s}
                                    type="button"
                                    className={`pd2-menu-item ${
                                      st === s ? "on" : ""
                                    }`}
                                    onClick={() => changeStatus(q, s)}
                                  >
                                    <StatusPill tone={enqTone(s)}>{s}</StatusPill>
                                    {st === s ? (
                                      <FaCheck size={10} className="pd2-menu-chk" />
                                    ) : null}
                                  </button>
                                ))}
                              </div>
                            </>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="pd2-inq-empty">
                  <FaComments size={22} />
                  <p>
                    {inquiries.length === 0
                      ? "No enquiries yet on this property."
                      : `No ${enqTab} inquiries.`}
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : null}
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
                l
                  ? {
                      ...l,
                      index: (l.index + 1) % l.list.length,
                    }
                  : l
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
    </>
  );
};

export default LeadPropertyDetailsModal;
