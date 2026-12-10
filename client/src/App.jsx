import { Navigate, Route, Routes } from 'react-router-dom';
import AuthLayout from './components/layout/AuthLayout.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import ChatWidget from './components/chat/ChatWidget.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import HomePage from './pages/HomePage.jsx';
import CarListPage from './pages/CarListPage.jsx';
import CarDetailPage from './pages/CarDetailPage.jsx';
import GuidePage from './pages/GuidePage.jsx';
import PoliciesPage from './pages/PoliciesPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import EkycUploadPage from './pages/EkycUploadPage.jsx';
import EkycConfirmPage from './pages/EkycConfirmPage.jsx';
import BookingConfirmPage from './pages/BookingConfirmPage.jsx';
import PaymentPage from './pages/PaymentPage.jsx';
import PaymentResultPage from './pages/PaymentResultPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import OrderDetailPage from './pages/OrderDetailPage.jsx';
import WalletsPage from './pages/WalletsPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import StaffDashboardPage from './pages/StaffDashboardPage.jsx';
import StaffSupportPage from './pages/StaffSupportPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import AdminCarsPage from './pages/AdminCarsPage.jsx';
import AdminEkycPage from './pages/AdminEkycPage.jsx';
import AdminEkycDetailPage from './pages/AdminEkycDetailPage.jsx';
import AdminOrdersPage from './pages/AdminOrdersPage.jsx';
import AdminOrderDetailPage from './pages/AdminOrderDetailPage.jsx';
import AdminTransactionsPage from './pages/AdminTransactionsPage.jsx';
import AdminTransactionDetailPage from './pages/AdminTransactionDetailPage.jsx';
import AdminUsersPage from './pages/AdminUsersPage.jsx';
import AdminReportsPage from './pages/AdminReportsPage.jsx';
import AdminContentPage from './pages/AdminContentPage.jsx';
import AdminChatbotPage from './pages/AdminChatbotPage.jsx';
import AdminPromotionsPage from './pages/AdminPromotionsPage.jsx';
import { ROLES } from './lib/roles.js';

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/cars" element={<CarListPage />} />
        <Route path="/cars/:id" element={<CarDetailPage />} />
        <Route path="/guide" element={<GuidePage />} />
        <Route path="/policies" element={<PoliciesPage />} />
        <Route path="/contact" element={<ContactPage />} />

        <Route path="/profile" element={<ProtectedRoute allowedRoles={[ROLES.CUSTOMER, ROLES.STAFF, ROLES.ADMIN]}><ProfilePage /></ProtectedRoute>} />
        <Route path="/ekyc" element={<ProtectedRoute allowedRoles={[ROLES.CUSTOMER, ROLES.STAFF, ROLES.ADMIN]}><EkycUploadPage /></ProtectedRoute>} />
        <Route path="/ekyc/confirm" element={<ProtectedRoute allowedRoles={[ROLES.CUSTOMER, ROLES.STAFF, ROLES.ADMIN]}><EkycConfirmPage /></ProtectedRoute>} />
        <Route path="/booking/confirm" element={<ProtectedRoute allowedRoles={[ROLES.CUSTOMER, ROLES.STAFF, ROLES.ADMIN]}><BookingConfirmPage /></ProtectedRoute>} />
        <Route path="/payment" element={<ProtectedRoute allowedRoles={[ROLES.CUSTOMER, ROLES.STAFF, ROLES.ADMIN]}><PaymentPage /></ProtectedRoute>} />
        <Route path="/payment/success" element={<PaymentResultPage success />} />
        <Route path="/payment/failed" element={<PaymentResultPage success={false} />} />
        <Route path="/orders" element={<ProtectedRoute allowedRoles={[ROLES.CUSTOMER, ROLES.STAFF, ROLES.ADMIN]}><OrdersPage /></ProtectedRoute>} />
        <Route path="/orders/:id" element={<ProtectedRoute allowedRoles={[ROLES.CUSTOMER, ROLES.STAFF, ROLES.ADMIN]}><OrderDetailPage /></ProtectedRoute>} />
        <Route path="/wallets" element={<ProtectedRoute allowedRoles={[ROLES.CUSTOMER, ROLES.STAFF, ROLES.ADMIN]}><WalletsPage /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute allowedRoles={[ROLES.CUSTOMER, ROLES.STAFF, ROLES.ADMIN]}><NotificationsPage /></ProtectedRoute>} />

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route path="/staff" element={<ProtectedRoute allowedRoles={[ROLES.STAFF, ROLES.ADMIN]}><StaffDashboardPage /></ProtectedRoute>} />
        <Route path="/staff/customers" element={<ProtectedRoute allowedRoles={[ROLES.STAFF, ROLES.ADMIN]}><AdminUsersPage mode="staff" /></ProtectedRoute>} />
        <Route path="/staff/cars" element={<ProtectedRoute allowedRoles={[ROLES.STAFF, ROLES.ADMIN]}><AdminCarsPage mode="staff" /></ProtectedRoute>} />
        <Route path="/staff/orders" element={<ProtectedRoute allowedRoles={[ROLES.STAFF, ROLES.ADMIN]}><AdminOrdersPage mode="staff" /></ProtectedRoute>} />
        <Route path="/staff/orders/:id" element={<ProtectedRoute allowedRoles={[ROLES.STAFF, ROLES.ADMIN]}><AdminOrderDetailPage mode="staff" /></ProtectedRoute>} />
        <Route path="/staff/ekyc" element={<ProtectedRoute allowedRoles={[ROLES.STAFF, ROLES.ADMIN]}><AdminEkycPage mode="staff" /></ProtectedRoute>} />
        <Route path="/staff/ekyc/:id" element={<ProtectedRoute allowedRoles={[ROLES.STAFF, ROLES.ADMIN]}><AdminEkycDetailPage mode="staff" /></ProtectedRoute>} />
        <Route path="/staff/chats" element={<ProtectedRoute allowedRoles={[ROLES.STAFF, ROLES.ADMIN]}><StaffSupportPage initialTab="chat" /></ProtectedRoute>} />
        <Route path="/staff/support" element={<ProtectedRoute allowedRoles={[ROLES.STAFF, ROLES.ADMIN]}><StaffSupportPage initialTab="tickets" /></ProtectedRoute>} />

        <Route path="/admin" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminDashboardPage /></ProtectedRoute>} />
        <Route path="/admin/cars" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminCarsPage /></ProtectedRoute>} />
        <Route path="/admin/car-types" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminCarsPage initialTab="types" /></ProtectedRoute>} />
        <Route path="/admin/ekyc" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminEkycPage /></ProtectedRoute>} />
        <Route path="/admin/ekyc/:id" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminEkycDetailPage /></ProtectedRoute>} />
        <Route path="/admin/orders" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminOrdersPage /></ProtectedRoute>} />
        <Route path="/admin/orders/:id" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminOrderDetailPage /></ProtectedRoute>} />
        <Route path="/admin/transactions" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminTransactionsPage /></ProtectedRoute>} />
        <Route path="/admin/transactions/:id" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminTransactionDetailPage /></ProtectedRoute>} />
        <Route path="/admin/promotions" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminPromotionsPage /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminUsersPage /></ProtectedRoute>} />
        <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminReportsPage /></ProtectedRoute>} />
        <Route path="/admin/content" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminContentPage /></ProtectedRoute>} />
        <Route path="/admin/chatbot" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminChatbotPage /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ChatWidget />
    </>
  );
}
