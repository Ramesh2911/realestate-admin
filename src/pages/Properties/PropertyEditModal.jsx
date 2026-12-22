import { useState, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import { propertyCode } from "../../utils/propertyCode";
import {
  FaImage,
  FaTimes,
  FaCheck,
  FaHome,
  FaTag,
  FaBed,
  FaMapMarkerAlt,
  FaSwimmingPool,
  FaImages,
  FaLayerGroup,
  FaStar,
  FaFire,
} from "react-icons/fa";
import {
  getPropertyByIdApi,
  updatePropertyApi,
  getCategoriesApi,
  getAmenitiesPublicApi,
} from "../../services/auth.api";
import { Modal } from "../../components/ListUI";
import "./PropertyEditModal.css";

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
  category_id: "",
  property_title: "",
  property_for: "Sale",
  property_type: "Residential",
  price: "",
  area: "",
  area_unit: "sq.ft",
  bedroom: "0",
  bathroom: "0",
  balcony: "0",
  parking: "0",
  furnishing: "Unfurnished",
  ownership: "Freehold",
  construction_status: "Ready to Move",
  possession_date: "",
  description: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  pincode: "",
  latitude: "",
  longitude: "",
  featured: 0,
  featured_order: "0",
  popular: 0,
  popular_order: "0",
};

const toDateInput = (v) => {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const Section = ({ icon, tone, title, hint, badge, badgeOn, children }) => (
  <section className="pe-section">
    <div className="pe-section-head">
      <span className={`pe-section-icon ${tone || ""}`}>{icon}</span>
      <div className="pe-section-meta">
        <h3>{title}</h3>
        {hint && <p>{hint}</p>}
      </div>
      {badge != null && badge !== "" && (
        <span className={`pe-badge ${badgeOn ? "on" : ""}`}>{badge}</span>
      )}
    </div>
    <div className="pe-section-body">{children}</div>
  </section>
);

const PropertyEditModal = ({ open, propertyId, onClose, onSaved }) => {
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [categories, setCategories] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [imagesToDelete, setImagesToDelete] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [newImagePreviews, setNewImagePreviews] = useState([]);
  const [existingFloorPlans, setExistingFloorPlans] = useState([]);
  const [removeFloorPlan, setRemoveFloorPlan] = useState(false);
  const [floorPlanFiles, setFloorPlanFiles] = useState([]);
  const [floorPlanPreviews, setFloorPlanPreviews] = useState([]);

  const setF = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const loadLookups = useCallback(async () => {
    try {
      const [catRes, amenRes] = await Promise.all([
        getCategoriesApi(),
        getAmenitiesPublicApi(),
      ]);
      setCategories(catRes?.data?.data || []);
      setAmenities(amenRes?.data?.data || []);
    } catch {
      /* lookups optional */
    }
  }, []);

  useEffect(() => {
    if (!open || !propertyId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      await loadLookups();
      try {
        const res = await getPropertyByIdApi(propertyId);
        const p = res?.data?.data;
        if (!p) throw new Error("Property not found");
        if (cancelled) return;
        setForm({
          category_id: p.category_id != null ? String(p.category_id) : "",
          property_title: p.property_title || "",
          property_for: p.property_for || "Sale",
          property_type: p.property_type || "Residential",
          price: p.price != null ? String(p.price) : "",
          area: p.area != null ? String(p.area) : "",
          area_unit: p.area_unit || "sq.ft",
          bedroom: String(p.bedroom ?? 0),
          bathroom: String(p.bathroom ?? 0),
          balcony: String(p.balcony ?? 0),
          parking: String(p.parking ?? 0),
          furnishing: p.furnishing || "Unfurnished",
          ownership: p.ownership || "Freehold",
          construction_status: p.construction_status || "Ready to Move",
          possession_date: toDateInput(p.possession_date),
          description: p.description || "",
          address: p.address || "",
          city: p.city || "",
          state: p.state || "",
          country: p.country || "India",
          pincode: p.pincode || "",
          latitude: p.latitude != null ? String(p.latitude) : "",
          longitude: p.longitude != null ? String(p.longitude) : "",
          featured: Number(p.featured) ? 1 : 0,
          featured_order: String(p.featured_order ?? 0),
          popular: Number(p.popular) ? 1 : 0,
          popular_order: String(p.popular_order ?? 0),
        });
        setExistingImages(Array.isArray(p.images) ? p.images : []);
        setImagesToDelete([]);
        setNewImages([]);
        setNewImagePreviews([]);
        const plans =
          Array.isArray(p.floor_plans) && p.floor_plans.length
            ? p.floor_plans
            : p.floor_plan_url
              ? [p.floor_plan_url]
              : p.floor_plan
                ? [`/uploads/property/floor-plans/${p.floor_plan}`]
                : [];
        setExistingFloorPlans(plans);
        setRemoveFloorPlan(false);
        setFloorPlanFiles([]);
        setFloorPlanPreviews([]);
        const ids = Array.isArray(p.amenity_ids)
          ? p.amenity_ids
          : Array.isArray(p.amenities)
            ? p.amenities.map((a) => a.id ?? a.amenity_id)
            : [];
        setSelectedAmenities(ids.map((x) => String(x)));
      } catch (err) {
        toast.error(
          err?.response?.data?.message || err.message || "Failed to load property."
        );
        onClose();
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, propertyId, loadLookups, onClose]);

  const onNewImages = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setNewImages((prev) => [...prev, ...files]);
    setNewImagePreviews((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
    e.target.value = "";
  };

  const removeNewImage = (index) => {
    setNewImages((prev) => prev.filter((_, i) => i !== index));
    setNewImagePreviews((prev) => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  const markImageForDeletion = (url) => {
    setImagesToDelete((prev) => [...prev, url]);
    setExistingImages((prev) => prev.filter((img) => img !== url));
  };

  const onFloorPlans = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setFloorPlanFiles((prev) => [...prev, ...files]);
    setFloorPlanPreviews((prev) => [
      ...prev,
      ...files.map((f) => URL.createObjectURL(f)),
    ]);
    setRemoveFloorPlan(false);
    e.target.value = "";
  };

  const removeNewFloorPlan = (index) => {
    setFloorPlanFiles((prev) => prev.filter((_, i) => i !== index));
    setFloorPlanPreviews((prev) => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  const removeExistingFloorPlan = (index) => {
    setExistingFloorPlans((prev) => prev.filter((_, i) => i !== index));
    setRemoveFloorPlan(true);
  };

  const toggleAmenity = (id) => {
    const key = String(id);
    setSelectedAmenities((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]
    );
  };

  const saveForm = async (e) => {
    e.preventDefault();
    if (!form.property_title.trim()) {
      toast.error("Title is required.");
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("category_id", String(parseInt(form.category_id, 10) || ""));
      fd.append("property_title", form.property_title.trim());
      fd.append("property_for", form.property_for);
      fd.append("property_type", form.property_type);
      fd.append("price", String(form.price ?? "").trim());
      fd.append("area", String(form.area ?? "").trim());
      fd.append("area_unit", form.area_unit);
      fd.append("bedroom", String(parseInt(form.bedroom, 10) || 0));
      fd.append("bathroom", String(parseInt(form.bathroom, 10) || 0));
      fd.append("balcony", String(parseInt(form.balcony, 10) || 0));
      fd.append("parking", String(parseInt(form.parking, 10) || 0));
      fd.append("furnishing", form.furnishing);
      fd.append("ownership", form.ownership);
      fd.append("construction_status", form.construction_status);
      if (form.possession_date) fd.append("possession_date", form.possession_date);
      fd.append("description", form.description);
      fd.append("address", form.address);
      fd.append("city", form.city);
      fd.append("state", form.state);
      fd.append("country", form.country);
      fd.append("pincode", form.pincode);
      if (form.latitude) fd.append("latitude", form.latitude);
      if (form.longitude) fd.append("longitude", form.longitude);
      fd.append("featured", String(form.featured ? 1 : 0));
      fd.append("featured_order", String(parseInt(form.featured_order, 10) || 0));
      fd.append("popular", String(form.popular ? 1 : 0));
      fd.append("popular_order", String(parseInt(form.popular_order, 10) || 0));
      fd.append(
        "amenities",
        JSON.stringify(selectedAmenities.map((x) => parseInt(x, 10)).filter(Boolean))
      );

      if (floorPlanFiles.length > 0) {
        floorPlanFiles.forEach((file) => fd.append("floor_plan", file));
      } else if (removeFloorPlan) {
        fd.append("remove_floor_plan", "1");
      } else if (existingFloorPlans.length > 0) {
        const names = existingFloorPlans
          .map((u) => String(u).split("/").pop())
          .filter(Boolean);
        if (names.length) fd.append("floor_plan", names.join(","));
      }

      if (imagesToDelete.length > 0) {
        const names = imagesToDelete.map((u) => String(u).split("/").pop());
        fd.append("deleted_images", JSON.stringify(names));
      }
      newImages.forEach((file) => fd.append("property_images", file));

      await updatePropertyApi(propertyId, fd);
      toast.success("Property updated successfully.");
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err.message || "Failed to update property."
      );
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  const photoCount = existingImages.length + newImages.length;
  const planCount = existingFloorPlans.length + floorPlanPreviews.length;

  return (
    <Modal
      open={open}
      onClose={() => {
        if (busy) return;
        onClose();
      }}
      size="xl"
      title="Edit Property"
      sub={propertyId ? `${propertyCode(propertyId)} · core fields, media & amenities` : ""}
      footer={
        <>
          <button
            type="button"
            className="lp-btn lp-btn-ghost"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="property-edit-form"
            className="lp-btn lp-btn-primary"
            disabled={busy || loading}
          >
            {busy && <span className="lp-spin" style={{ display: "inline-flex" }} />}
            Save changes
          </button>
        </>
      }
    >
      {loading ? (
        <div className="pe-loading">
          <div className="pe-ring" />
          Loading property…
        </div>
      ) : (
        <form id="property-edit-form" className="pe-form" onSubmit={saveForm}>
          <Section
            icon={<FaHome />}
            tone="blue"
            title="Basic Information"
            hint="Title, listing type, pricing and description"
          >
            <div className="pe-grid">
              <div className="lp-field full">
                <label htmlFor="pe-title">Title *</label>
                <input
                  id="pe-title"
                  type="text"
                  required
                  value={form.property_title}
                  onChange={(e) => setF("property_title", e.target.value)}
                  placeholder="Property title"
                />
              </div>
              <div className="lp-field">
                <label htmlFor="pe-category">Category</label>
                <select
                  id="pe-category"
                  value={form.category_id}
                  onChange={(e) => setF("category_id", e.target.value)}
                >
                  <option value="">-- Select --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.category_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="lp-field">
                <label htmlFor="pe-for">List For</label>
                <select
                  id="pe-for"
                  value={form.property_for}
                  onChange={(e) => setF("property_for", e.target.value)}
                >
                  <option value="Sale">For Sale</option>
                  <option value="Rent">For Rent</option>
                </select>
              </div>
              <div className="lp-field">
                <label htmlFor="pe-type">Property Type</label>
                <select
                  id="pe-type"
                  value={form.property_type}
                  onChange={(e) => setF("property_type", e.target.value)}
                >
                  <option value="Residential">Residential</option>
                  <option value="Commercial">Commercial</option>
                </select>
              </div>
              <div className="lp-field">
                <label htmlFor="pe-price">Price (₹) *</label>
                <input
                  id="pe-price"
                  type="text"
                  required
                  value={form.price}
                  onChange={(e) => setF("price", e.target.value)}
                  placeholder="e.g. 4500000"
                />
              </div>
              <div className="lp-field full">
                <label htmlFor="pe-description">Description</label>
                <textarea
                  id="pe-description"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setF("description", e.target.value)}
                  placeholder="Listing description…"
                />
              </div>
            </div>
          </Section>

          <Section
            icon={<FaTag />}
            tone="green"
            title="Specifications"
            hint="Size, rooms, furnishing and status"
          >
            <div className="pe-grid" style={{ marginBottom: 14 }}>
              <div className="lp-field">
                <label htmlFor="pe-area">Area</label>
                <input
                  id="pe-area"
                  type="text"
                  value={form.area}
                  onChange={(e) => setF("area", e.target.value)}
                  placeholder="e.g. 1200"
                />
              </div>
              <div className="lp-field">
                <label htmlFor="pe-area-unit">Area Unit</label>
                <select
                  id="pe-area-unit"
                  value={form.area_unit}
                  onChange={(e) => setF("area_unit", e.target.value)}
                >
                  <option value="sq.ft">sq.ft</option>
                  <option value="sq.m">sq.m</option>
                  <option value="sq.yd">sq.yd</option>
                  <option value="acre">acre</option>
                  <option value="bigha">bigha</option>
                </select>
              </div>
            </div>

            <div className="pe-specs" style={{ marginBottom: 14 }}>
              <label className="pe-spec" htmlFor="pe-bed">
                <span>Bedrooms</span>
                <input
                  id="pe-bed"
                  type="number"
                  min="0"
                  value={form.bedroom}
                  onChange={(e) => setF("bedroom", e.target.value)}
                />
              </label>
              <label className="pe-spec" htmlFor="pe-bath">
                <span>Bathrooms</span>
                <input
                  id="pe-bath"
                  type="number"
                  min="0"
                  value={form.bathroom}
                  onChange={(e) => setF("bathroom", e.target.value)}
                />
              </label>
              <label className="pe-spec" htmlFor="pe-balcony">
                <span>Balconies</span>
                <input
                  id="pe-balcony"
                  type="number"
                  min="0"
                  value={form.balcony}
                  onChange={(e) => setF("balcony", e.target.value)}
                />
              </label>
              <label className="pe-spec" htmlFor="pe-parking">
                <span>Parking</span>
                <input
                  id="pe-parking"
                  type="number"
                  min="0"
                  value={form.parking}
                  onChange={(e) => setF("parking", e.target.value)}
                />
              </label>
            </div>

            <div className="pe-grid">
              <div className="lp-field">
                <label htmlFor="pe-furnishing">Furnishing</label>
                <select
                  id="pe-furnishing"
                  value={form.furnishing}
                  onChange={(e) => setF("furnishing", e.target.value)}
                >
                  <option value="Unfurnished">Unfurnished</option>
                  <option value="Semi Furnished">Semi Furnished</option>
                  <option value="Fully Furnished">Fully Furnished</option>
                </select>
              </div>
              <div className="lp-field">
                <label htmlFor="pe-ownership">Ownership</label>
                <select
                  id="pe-ownership"
                  value={form.ownership}
                  onChange={(e) => setF("ownership", e.target.value)}
                >
                  <option value="Freehold">Freehold</option>
                  <option value="Leasehold">Leasehold</option>
                  <option value="Co-operative Society">Co-operative Society</option>
                </select>
              </div>
              <div className="lp-field">
                <label htmlFor="pe-construction">Construction Status</label>
                <select
                  id="pe-construction"
                  value={form.construction_status}
                  onChange={(e) => setF("construction_status", e.target.value)}
                >
                  <option value="Ready to Move">Ready to Move</option>
                  <option value="Under Construction">Under Construction</option>
                  <option value="New Launch">New Launch</option>
                </select>
              </div>
              <div className="lp-field">
                <label htmlFor="pe-possession">Possession Date</label>
                <input
                  id="pe-possession"
                  type="date"
                  value={form.possession_date}
                  onChange={(e) => setF("possession_date", e.target.value)}
                />
              </div>
            </div>
          </Section>

          <Section
            icon={<FaStar />}
            tone="amber"
            title="Home Sections"
            hint="Show this listing on the home page Featured / Popular strips"
            badge={
              form.featured || form.popular
                ? [form.featured ? "Featured" : null, form.popular ? "Popular" : null].filter(Boolean).join(" · ")
                : "Off"
            }
            badgeOn={Boolean(form.featured || form.popular)}
          >
            <div className="pe-home-sections">
              <div className="pe-home-row">
                <label className="pe-home-toggle">
                  <input
                    type="checkbox"
                    checked={Boolean(form.featured)}
                    onChange={(e) => setF("featured", e.target.checked ? 1 : 0)}
                  />
                  <span className="pe-home-icon featured">
                    <FaStar size={11} />
                  </span>
                  <span className="pe-home-label">
                    <strong>Featured Properties</strong>
                    <em>Home · Featured strip</em>
                  </span>
                </label>
                <div className="pe-home-order">
                  <label htmlFor="pe-featured-order">Position</label>
                  <input
                    id="pe-featured-order"
                    type="number"
                    min="0"
                    step="1"
                    value={form.featured_order}
                    disabled={!form.featured}
                    onChange={(e) => setF("featured_order", e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="pe-home-row">
                <label className="pe-home-toggle">
                  <input
                    type="checkbox"
                    checked={Boolean(form.popular)}
                    onChange={(e) => setF("popular", e.target.checked ? 1 : 0)}
                  />
                  <span className="pe-home-icon popular">
                    <FaFire size={11} />
                  </span>
                  <span className="pe-home-label">
                    <strong>Popular Properties</strong>
                    <em>Home · Popular strip (manual order)</em>
                  </span>
                </label>
                <div className="pe-home-order">
                  <label htmlFor="pe-popular-order">Position</label>
                  <input
                    id="pe-popular-order"
                    type="number"
                    min="0"
                    step="1"
                    value={form.popular_order}
                    disabled={!form.popular}
                    onChange={(e) => setF("popular_order", e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>

              <p className="pe-home-hint">
                Position <strong>0</strong> = auto (id order). Use 1, 2, 3… to pin a specific slot — lower number appears first.
              </p>
            </div>
          </Section>

          <Section
            icon={<FaMapMarkerAlt />}
            tone="amber"
            title="Location"
            hint="Address and optional map coordinates"
          >
            <div className="pe-grid">
              <div className="lp-field full">
                <label htmlFor="pe-address">Address</label>
                <input
                  id="pe-address"
                  type="text"
                  value={form.address}
                  onChange={(e) => setF("address", e.target.value)}
                  placeholder="Street address"
                />
              </div>
              <div className="lp-field">
                <label htmlFor="pe-city">City</label>
                <input
                  id="pe-city"
                  type="text"
                  value={form.city}
                  onChange={(e) => setF("city", e.target.value)}
                />
              </div>
              <div className="lp-field">
                <label htmlFor="pe-state">State</label>
                <input
                  id="pe-state"
                  type="text"
                  value={form.state}
                  onChange={(e) => setF("state", e.target.value)}
                />
              </div>
              <div className="lp-field">
                <label htmlFor="pe-country">Country</label>
                <input
                  id="pe-country"
                  type="text"
                  value={form.country}
                  onChange={(e) => setF("country", e.target.value)}
                />
              </div>
              <div className="lp-field">
                <label htmlFor="pe-pincode">Pincode</label>
                <input
                  id="pe-pincode"
                  type="text"
                  value={form.pincode}
                  onChange={(e) => setF("pincode", e.target.value)}
                />
              </div>
            </div>
          </Section>

          <Section
            icon={<FaSwimmingPool />}
            tone="green"
            title="Amenities"
            hint="Tap chips to include or exclude"
            badge={`${selectedAmenities.length} selected`}
            badgeOn={selectedAmenities.length > 0}
          >
            {amenities.length === 0 ? (
              <div className="pe-empty">No amenities available.</div>
            ) : (
              <div className="pe-amenities">
                {amenities.map((a) => {
                  const checked = selectedAmenities.includes(String(a.id));
                  return (
                    <button
                      key={a.id}
                      type="button"
                      className={`pe-amenity ${checked ? "on" : ""}`}
                      onClick={() => toggleAmenity(a.id)}
                      aria-pressed={checked}
                    >
                      <span className="pe-check">
                        <FaCheck />
                      </span>
                      <span className="pe-name">{a.amenity_name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </Section>

          <Section
            icon={<FaImages />}
            tone="rose"
            title="Gallery Images"
            hint="Main photos shown on the listing"
            badge={`${photoCount} photo${photoCount === 1 ? "" : "s"}`}
            badgeOn={photoCount > 0}
          >
            <div className="pe-media-bar">
              <label className="lp-btn lp-btn-ghost" style={{ cursor: "pointer", marginBottom: 0 }}>
                <FaImage size={12} />
                Add images
                <input type="file" accept="image/*" multiple hidden onChange={onNewImages} />
              </label>
              <span className="hint">PNG, JPG · up to 20 per save</span>
            </div>

            {(existingImages.length > 0 || newImagePreviews.length > 0) && (
              <div className="pe-thumbs">
                {existingImages.map((url, i) => (
                  <div key={`ex-${i}`} className="pe-thumb">
                    <img src={resolveImageUrl(url)} alt="" />
                    <button
                      type="button"
                      className="pe-x"
                      onClick={() => markImageForDeletion(url)}
                      title="Remove image"
                    >
                      <FaTimes />
                    </button>
                    <span className="pe-tag current">Current</span>
                  </div>
                ))}
                {newImagePreviews.map((src, i) => (
                  <div key={`new-${i}`} className="pe-thumb new">
                    <img src={src} alt="" />
                    <button
                      type="button"
                      className="pe-x"
                      onClick={() => removeNewImage(i)}
                      title="Remove image"
                    >
                      <FaTimes />
                    </button>
                    <span className="pe-tag">New</span>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section
            icon={<FaLayerGroup />}
            tone="blue"
            title="Floor Plans"
            hint="Layout images for the property"
            badge={`${planCount} plan${planCount === 1 ? "" : "s"}`}
            badgeOn={planCount > 0}
          >
            <div className="pe-media-bar">
              <label className="lp-btn lp-btn-ghost" style={{ cursor: "pointer", marginBottom: 0 }}>
                <FaImage size={12} />
                Add floor plans
                <input type="file" accept="image/*" multiple hidden onChange={onFloorPlans} />
              </label>
              <span className="hint">Up to 10 images</span>
            </div>

            {(existingFloorPlans.length > 0 || floorPlanPreviews.length > 0) && (
              <div className="pe-thumbs">
                {floorPlanPreviews.map((src, i) => (
                  <div key={`fp-new-${i}`} className="pe-thumb plan new">
                    <img src={src} alt="" />
                    <button
                      type="button"
                      className="pe-x"
                      onClick={() => removeNewFloorPlan(i)}
                      title="Remove floor plan"
                    >
                      <FaTimes />
                    </button>
                    <span className="pe-tag">New</span>
                  </div>
                ))}
                {existingFloorPlans.map((url, i) => (
                  <div key={`fp-ex-${i}`} className="pe-thumb plan">
                    <img src={resolveImageUrl(url)} alt="" />
                    <button
                      type="button"
                      className="pe-x"
                      onClick={() => removeExistingFloorPlan(i)}
                      title="Remove floor plan"
                    >
                      <FaTimes />
                    </button>
                    <span className="pe-tag current">Current</span>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </form>
      )}
    </Modal>
  );
};

export default PropertyEditModal;
