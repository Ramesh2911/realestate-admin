import { lazy, Suspense } from "react";
import {
  Routes,
  Route,
  Navigate
}
  from "react-router-dom";
import { ToastContainer } from "react-toastify";
import ProtectedRoute from "./routes/ProtectedRoutes";
import AdminLayout from "./layouts/AdminLayout";

//Pages (code-split: only the visited route is downloaded)
const Login = lazy(() => import("./pages/Auth/Login"));
const Dashboard = lazy(() => import("./pages/Dashboard/Dashboard"));
const MyProfile = lazy(() => import("./pages/Profile/MyProfile"));
const AllProperties = lazy(() => import("./pages/Properties/AllProperties"));
const PropertyTypes = lazy(() => import("./pages/Properties/PropertyTypes"));
const Amenities = lazy(() => import("./pages/Properties/Amenities"));
const Brokers = lazy(() => import("./pages/Broker/Brokers"));
const Developer = lazy(() => import("./pages/Developer/Developer"));
const Owners = lazy(() => import("./pages/Owner/Owners"));
const Leads = lazy(() => import("./pages/Lead/Leads"));
const Loans = lazy(() => import("./pages/Loan/Loans"));
const Newsletter = lazy(() => import("./pages/Newsletter/Newsletter"));
const SiteVisits = lazy(() => import("./pages/SiteVisit/SiteVisits"));
const Deals = lazy(() => import("./pages/Deal/Deals"));
const Commissions = lazy(() => import("./pages/Commission/Commissions"));
const Reports = lazy(() => import("./pages/Report/Reports"));
const Roles = lazy(() => import("./pages/Role/Roles"));
const Settings = lazy(() => import("./pages/Setting/Settings"));
const AddProperty = lazy(() => import("./pages/Properties/AddProperty"));
const Buyers = lazy(() => import("./pages/Buyer/Buyers"));
const ActivityLogs = lazy(() => import("./pages/ActivityLogs/ActivityLogs"));
const SEOManagement = lazy(() => import("./pages/SEO/SEOManagement"));
const FooterManager = lazy(() => import("./pages/Footer/FooterManager"));
const PageContent = lazy(() => import("./pages/Content/PageContent"));
const BlogManager = lazy(() => import("./pages/Blog/BlogManager"));
const Partners = lazy(() => import("./pages/Partner/Partners"));
const Banners = lazy(() => import("./pages/Banner/Banners"));

function RouteFallback() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        minHeight: "60vh",
        color: "#1e4c8c",
        fontFamily: "Manrope, system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: 36,
          height: 36,
          border: "3px solid #dbe6f5",
          borderTopColor: "#1e4c8c",
          borderRadius: "50%",
          animation: "spin 0.8s linear infinite",
        }}
      />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <span style={{ fontSize: 13, color: "#5b6b82" }}>Loading…</span>
    </div>
  );
}

function App() {
  return (
    <>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        closeOnClick
        pauseOnHover
        draggable
        theme="colored"
      />

      <Suspense fallback={<RouteFallback />}>
        <Routes>

          <Route path="/" element={<Login />} />

          <Route
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/my-profile" element={<MyProfile />} />
            <Route path="/add-property" element={<AddProperty />} />
            <Route path="/properties" element={<AllProperties />} />
            <Route path="/property-types" element={<PropertyTypes />} />
            <Route path="/amenities" element={<Amenities />} />
            <Route path="/brokers" element={<Brokers />} />
            <Route path="/developers" element={<Developer />} />
            <Route path="/owners" element={<Owners />} />
            <Route path="/buyers" element={<Buyers />} />
            <Route path="/leads" element={<Leads />} />
            <Route path="/loans" element={<Loans />} />
            <Route path="/newsletter" element={<Newsletter />} />
            <Route path="/site-visits" element={<SiteVisits />} />
            <Route path="/deals" element={<Deals />} />
            <Route path="/commissions" element={<Commissions />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/roles" element={<Roles />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/activity-logs" element={<ActivityLogs />} />
            <Route path="/seo" element={<SEOManagement />} />
            <Route path="/footer" element={<FooterManager />} />
            <Route path="/page-content" element={<PageContent />} />
            <Route path="/blog-posts" element={<BlogManager />} />
            <Route path="/partners" element={<Partners />} />
            <Route path="/banners" element={<Banners />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default App;
