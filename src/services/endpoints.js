export const AUTH = {
  LOGIN: "/auth/login",
  LOGOUT: "/auth/logout",
  PROFILE: "/auth/profile",
  UPDATE_PROFILE: "/auth/update-profile",
  CHANGE_PASSWORD: "/auth/change-password",
};

export const USER = {
  GET_OWNER: "/users/owners",
  GET_BROKER: "/users/brokers",
  GET_DEVELOPER: "/users/developers",
  GET_BUYER: "/users/buyers",
};

export const PROPERTY = {
  GET_ALL: "/properties/all",
  BY_ID: (id) => `/properties/details/${id}`,
  INQUIRIES: (id) => `/properties/admin/inquiries/${id}`,
  INQUIRY_STATUS: (id) => `/properties/inquiries/${id}/status`,
  UPDATE: (id) => `/properties/update/${id}`,
  APPROVE: (id) => `/properties/admin/approve/${id}`,
  REJECT: (id) => `/properties/admin/reject/${id}`,
  STATUS: (id) => `/properties/admin/status/${id}`,
  FEATURED: (id) => `/properties/admin/featured/${id}`,
  VERIFY: (id) => `/properties/admin/verify/${id}`,
  DELETE: (id) => `/properties/delete/${id}`,
  CATEGORIES: "/properties/categories",
  AMENITIES: "/properties/amenities",
  TOP_VIEWS: "/properties/admin/top-views",
};

export const AMENITIES = {
  LIST: "/properties/amenities/all",
  BASE: "/properties/amenities",
  BY_ID: (id) => `/properties/amenities/${id}`,
};

export const DASHBOARD = {
  STATS: "/dashboard/stats",
  ADMIN_STATS: "/dashboard/admin/stats",
  LOGS: "/dashboard/logs",
  PROPERTY_STATS: "/dashboard/property-stats",
};

export const LEADS = {
  REQUIREMENTS: "/leads/requirements",
  REQUIREMENT_BY_ID: (id) => `/leads/requirements/${id}`,
  INTERESTS: "/leads/interests",
  ALL: "/leads/all",
  NEWSLETTER: "/leads/newsletter",
  NEWSLETTER_BY_ID: (id) => `/leads/newsletter/${id}`,
};

export const LOANS = {
  LIST: "/loans",
};

export const CONTACT = {
  LIST: "/contact",
};

export const PARTNERS = {
  LIST: "/partners",
  ADMIN: "/partners/admin",
  BY_ID: (id) => `/partners/${id}`,
};

export const BANNERS = {
  LIST: "/banners",
  ADMIN: "/banners/admin",
  BY_ID: (id) => `/banners/${id}`,
};

export const NOTIFICATIONS = {
  LIST: "/notifications",
  UNREAD: "/notifications/unread-count",
  MARK_READ: (id) => `/notifications/read/${id}`,
  MARK_ALL: "/notifications/read-all",
};

export const SEO = {
  PAGES: "/seo/pages",
  PAGE_BY_ID: (id) => `/seo/pages/${id}`,
};

export const SETTINGS = {
  BASE: "/settings",
};

export const FOOTER = {
  CONTACT: "/footer/contact",
  LINKS: "/footer/links",
  LINK_BY_ID: (id) => `/footer/links/${id}`,
};

export const CONTENT = {
  BASE: "/content",
  GALLERY_IMAGE: "/content/gallery-image",
};

export const BLOG = {
  LIST: "/blog/all",
  BASE: "/blog",
  BY_ID: (id) => `/blog/${id}`,
};
