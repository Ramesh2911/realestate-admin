import { useState, useEffect } from "react";
import { toast } from "react-toastify";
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
  FaClock,
  FaSyncAlt,
} from "react-icons/fa";
import {
  getPropertyByIdApi,
  getPropertyInquiriesApi,
  getCategoriesApi,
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

  useEffect(() => {
    if (!open || !propertyId) {
      setData(null);
      setInquiries([]);
      setCatMap({});
      setLightbox(null);
      return;
    }
    let alive = true;
    (async () => {
      setLoading(true);
      setError(null);
      setLightbox(null);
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

  return (
    <>
      <Modal
        open={!!open}
        onClose={onClose}
        size="lg"
        title="Property Details"
        sub={
          data
            ? `Listing #${data.id}`
            : propertyId
              ? `Listing #${propertyId}`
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
              {images.length > 0 ? (
                <div className="pd-hero-count">
                  <FaImages size={10} />
                  1 / {images.length}
                </div>
              ) : null}
              <div className="pd-hero-bottom">
                <div className="pd-hero-info">
                  <div className="pd-hero-title">
                    {data.property_title || "Untitled Property"}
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

            {/* ── Posted By ── */}
            <div className="pd-poster">
              <div className="pd-poster-avatar">{initialsOf(posterName)}</div>
              <div className="pd-poster-main">
                <div className="pd-poster-name">
                  {posterName || "Unknown poster"}
                  <span
                    className={`pd-poster-badge ${String(
                      data.poster_type || ""
                    ).toLowerCase()}`}
                  >
                    {data.poster_type || "—"}
                  </span>
                </div>
                {data.poster_email ? (
                  <a
                    className="pd-poster-mail"
                    href={`mailto:${data.poster_email}`}
                    title="Email property poster"
                  >
                    <FaEnvelope size={11} />
                    {data.poster_email}
                  </a>
                ) : null}
                <div className="pd-poster-sub">
                  Listed {fmtDate(data.created_at)} · {data.property_for || "—"}{" "}
                  · {data.property_type || "Property"}
                </div>
              </div>
              <div className="pd-poster-actions">
                <a
                  className="pd-call"
                  href={data.poster_phone ? `tel:${data.poster_phone}` : undefined}
                  onClick={(e) => {
                    if (!data.poster_phone) e.preventDefault();
                  }}
                >
                  <span className="pd-call-ico">
                    <FaPhone size={12} />
                  </span>
                  <span className="pd-call-txt">
                    <em>Contact phone</em>
                    <strong>{data.poster_phone || "Not provided"}</strong>
                  </span>
                </a>
                <button
                  type="button"
                  className="pd-copy-btn"
                  title="Copy phone number"
                  onClick={() =>
                    copyText(data.poster_phone, "Phone number copied.")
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
                    <span className="k">List For</span>
                    <span className="v">{data.property_for || "—"}</span>
                  </div>
                  <div className="pd-fact">
                    <span className="k">Property Type</span>
                    <span className="v">{data.property_type || "—"}</span>
                  </div>
                  <div className="pd-fact">
                    <span className="k">Category</span>
                    <span className="v">{categoryName}</span>
                  </div>
                  <div className="pd-fact">
                    <span className="k">Area</span>
                    <span className="v">
                      {data.area
                        ? `${fmtNum(data.area)} ${data.area_unit || "sq.ft"}`
                        : "—"}
                    </span>
                  </div>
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

            {/* ── Enquiries ── */}
            <div className="pd-section">
              <div className="pd-sec-head">
                <span className="pd-sec-icon rose">
                  <FaComments />
                </span>
                <div className="pd-sec-meta">
                  <h3>Enquiries</h3>
                  <p>
                    {inquiries.length} received on this property
                  </p>
                </div>
              </div>
              <div className="pd-sec-body">
                {inquiries.length > 0 ? (
                  <div className="pd-enq-list">
                    {inquiries.map((q) => (
                      <div key={q.id} className="pd-enq-row">
                        <div className="pd-enq-avatar">{initialsOf(q.name)}</div>
                        <div className="pd-enq-main">
                          <div className="pd-enq-top">
                            <span className="pd-enq-name">
                              {q.name || "Guest buyer"}
                            </span>
                            <StatusPill tone={enqTone(q.status)}>
                              {q.status || "New"}
                            </StatusPill>
                          </div>
                          <div className="pd-enq-meta">
                            {q.phone ? (
                              <a
                                className="pd-enq-phone"
                                href={`tel:${q.phone}`}
                              >
                                <FaPhone size={10} />
                                {q.phone}
                              </a>
                            ) : (
                              <span className="pd-enq-phone off">
                                No phone provided
                              </span>
                            )}
                            {q.email ? (
                              <span className="pd-enq-email">{q.email}</span>
                            ) : null}
                            <span className="pd-enq-when">
                              <FaClock size={10} />
                              {fmtWhen(q.created_at)}
                            </span>
                            {q.phone ? (
                              <button
                                type="button"
                                className="pd-enq-copy"
                                title="Copy phone number"
                                onClick={() =>
                                  copyText(q.phone, "Phone number copied.")
                                }
                              >
                                <FaCopy size={10} />
                              </button>
                            ) : null}
                          </div>
                          {q.message ? (
                            <p className="pd-enq-msg">{q.message}</p>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="pd-gal-empty">
                    No enquiries yet on this property.
                  </div>
                )}
              </div>
            </div>
          </>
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
