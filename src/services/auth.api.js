import API from "./api";
import {
  AUTH,
  PROPERTY,
  AMENITIES,
  USER,
  DASHBOARD,
  LEADS,
  LOANS,
  CONTACT,
  PARTNERS,
  BANNERS,
  NOTIFICATIONS,
  SEO,
  SETTINGS,
  FOOTER,
  CONTENT,
  BLOG,
} from "./endpoints";

export const loginApi = (payload) => API.post(AUTH.LOGIN, payload);
export const logoutApi = () => API.post(AUTH.LOGOUT);
export const getProfileApi = () => API.get(AUTH.PROFILE);
export const updateProfileApi = (formData) =>
  API.put(AUTH.UPDATE_PROFILE, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const changePasswordApi = (payload) =>
  API.put(AUTH.CHANGE_PASSWORD, payload);

export const getOwnerApi = (params) => API.get(USER.GET_OWNER, { params });
export const getBrokerApi = (params) => API.get(USER.GET_BROKER, { params });
export const getDeveloperApi = (params) => API.get(USER.GET_DEVELOPER, { params });
export const getBuyerApi = (params) => API.get(USER.GET_BUYER, { params });

export const getPropertyApi = (params) => API.get(PROPERTY.GET_ALL, { params });
export const getPropertyByIdApi = (id) => API.get(PROPERTY.BY_ID(id));
export const getPropertyInquiriesApi = (id) => API.get(PROPERTY.INQUIRIES(id));
export const updateInquiryStatusApi = (id, status) =>
  API.patch(PROPERTY.INQUIRY_STATUS(id), { status });
// Note 19 — admin top-15 properties ranked by views
export const getTopViewsApi = () => API.get(PROPERTY.TOP_VIEWS);
export const updatePropertyApi = (id, formData) =>
  API.put(PROPERTY.UPDATE(id), formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const getCategoriesApi = () => API.get(PROPERTY.CATEGORIES);
export const getAmenitiesPublicApi = () => API.get(PROPERTY.AMENITIES);
export const approvePropertyApi = (id, payload = {}) => API.patch(PROPERTY.APPROVE(id), payload);
export const rejectPropertyApi = (id, payload = {}) => API.patch(PROPERTY.REJECT(id), payload);
export const makeFeaturedApi = (id, featured) =>
API.patch(PROPERTY.FEATURED(id), { featured: featured ? 1 : 0 });
export const verifyPropertyApi = (id, verified) =>
  API.patch(PROPERTY.VERIFY(id), { verified: verified ? 1 : 0 });

export const getDashboardStatsApi = () => API.get(DASHBOARD.STATS);
export const getAdminStatsApi = () => API.get(DASHBOARD.ADMIN_STATS);
export const getLogsApi = (params) => API.get(DASHBOARD.LOGS, { params });
export const getPropertyStatsApi = () => API.get(DASHBOARD.PROPERTY_STATS);

export const getLeadsApi = (params) => API.get(LEADS.REQUIREMENTS, { params });
export const createLeadApi = (payload) => API.post(LEADS.REQUIREMENTS, payload);
export const updateLeadApi = (id, payload) =>
  API.put(LEADS.REQUIREMENT_BY_ID(id), payload);
export const deleteLeadApi = (id) => API.delete(LEADS.REQUIREMENT_BY_ID(id));
export const getAllInterestsApi = (params) =>
  API.get(LEADS.INTERESTS, { params });

// Combined lead feed — ?view=account|property
export const getAllLeadsApi = (view = "account", params) =>
  API.get(LEADS.ALL, { params: { view, ...params } });

// Newsletter subscribers
export const getNewsletterApi = (params) =>
  API.get(LEADS.NEWSLETTER, { params });
export const deleteNewsletterApi = (id) =>
  API.delete(LEADS.NEWSLETTER_BY_ID(id));

// Contact / inquiry inbox (footer + contact form)
export const getContactMessagesApi = (params) =>
  API.get(CONTACT.LIST, { params });

// Loan applications (view-only list)
export const getLoansApi = (params) => API.get(LOANS.LIST, { params });

// Partner developers (dynamic logo marquee)
export const getPartnersAdminApi = () => API.get(PARTNERS.ADMIN);
export const createPartnerApi = (formData) =>
  API.post(PARTNERS.LIST, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const updatePartnerApi = (id, formData) =>
  API.put(PARTNERS.BY_ID(id), formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const deletePartnerApi = (id) => API.delete(PARTNERS.BY_ID(id));

// Home hero banners
export const getBannersAdminApi = () => API.get(BANNERS.ADMIN);
export const createBannerApi = (formData) =>
  API.post(BANNERS.LIST, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const updateBannerApi = (id, formData) =>
  API.put(BANNERS.BY_ID(id), formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const deleteBannerApi = (id) => API.delete(BANNERS.BY_ID(id));

export const deletePropertyApi = (id) => API.delete(PROPERTY.DELETE(id));

// Amenities management (Super Admin)
export const getAmenitiesAdminApi = () => API.get(AMENITIES.LIST);
export const createAmenityApi = (payload) => API.post(AMENITIES.BASE, payload);
export const updateAmenityApi = (id, payload) => API.put(AMENITIES.BY_ID(id), payload);
export const deleteAmenityApi = (id) => API.delete(AMENITIES.BY_ID(id));

export const getNotificationsApi = (params) => API.get(NOTIFICATIONS.LIST, { params });
export const getUnreadCountApi = () => API.get(NOTIFICATIONS.UNREAD);
export const markNotificationReadApi = (id) => API.patch(NOTIFICATIONS.MARK_READ(id));
export const markAllReadApi = () => API.patch(NOTIFICATIONS.MARK_ALL);

export const getSeoPagesApi = () => API.get(SEO.PAGES);
export const createSeoPageApi = (data) => API.post(SEO.PAGES, data);
export const updateSeoPageApi = (id, data) => API.put(SEO.PAGE_BY_ID(id), data);
export const deleteSeoPageApi = (id) => API.delete(SEO.PAGE_BY_ID(id));

export const getSettingsApi = () => API.get(SETTINGS.BASE);
export const updateSettingsApi = (payload) => API.put(SETTINGS.BASE, payload);

// Website footer (contact + useful links)
export const getFooterContactApi = () => API.get(FOOTER.CONTACT);
export const updateFooterContactApi = (payload) => API.put(FOOTER.CONTACT, payload);
export const getFooterLinksApi = () => API.get(FOOTER.LINKS);
export const createFooterLinkApi = (payload) => API.post(FOOTER.LINKS, payload);
export const updateFooterLinkApi = (id, payload) => API.put(FOOTER.LINK_BY_ID(id), payload);
export const deleteFooterLinkApi = (id) => API.delete(FOOTER.LINK_BY_ID(id));

// Page content (about_*, contact_*)
export const getContentApi = () => API.get(CONTENT.BASE);
export const updateContentApi = (payload) => API.put(CONTENT.BASE, payload);
export const uploadContentGalleryApi = (formData) =>
  API.post(CONTENT.GALLERY_IMAGE, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const deleteContentGalleryApi = (url) =>
  API.delete(CONTENT.GALLERY_IMAGE, { data: { url } });

// Blog posts
export const getBlogPostsApi = () => API.get(BLOG.LIST);
export const createBlogPostApi = (formData) =>
  API.post(BLOG.BASE, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const updateBlogPostApi = (id, formData) =>
  API.put(BLOG.BY_ID(id), formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const updateBlogPostJsonApi = (id, payload) =>
  API.put(BLOG.BY_ID(id), payload);
export const deleteBlogPostApi = (id) => API.delete(BLOG.BY_ID(id));
