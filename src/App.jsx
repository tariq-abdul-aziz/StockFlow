import React, { lazy, Suspense } from "react";
import { Routes, Route } from "react-router";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import LogIn from "./pages/LogIn";
import Dashboard from "./pages/Dashboard";
import Invoices from "./pages/Invoices";
import ProForma from "./pages/ProForma";
import Inventory from "./pages/Inventory";
import StockIn from "./pages/StockIn";
import StockOut from "./pages/StockOut";
import Customers from "./pages/Customers";
import Settings from "./pages/Settings";

const DocumentViewer = lazy(() => import("./pages/DocumentViewer"));
const CreateInvoice = lazy(() => import("./pages/CreateInvoice"));
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const AddProducts = lazy(() => import("./pages/AddProducts"));
const CustomerDetails = lazy(() => import("./pages/CustomerDetails"));
const DashboardLayout = lazy(() => import("./layouts/DashboardLayout"));
const Reports = lazy(() => import("./pages/Reports"));

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-[60vh] text-sm text-gray-500">
    Loading...
  </div>
);

const App = () => {
  return (
    <AuthProvider>
      <div className="text-blac">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public Route */}
            <Route path="/" element={<LogIn />} />

            {/* All Protected Route */}
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/invoices" element={<Invoices />} />
              <Route path="/invoices/create" element={<CreateInvoice />} />
              <Route
                path="/invoices/:id"
                element={<DocumentViewer type="invoice" />}
              />
              <Route path="/proforma" element={<ProForma />} />
              <Route
                path="/proforma/:id"
                element={<DocumentViewer type="proforma" />}
              />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/inventory/:id" element={<ProductDetails />} />
              <Route path="/inventory/add" element={<AddProducts />} />
              <Route path="/stock-in" element={<StockIn />} />
              <Route path="/stock-out" element={<StockOut />} />
              <Route path="/customers" element={<Customers />} />
              <Route path="/customers/:id" element={<CustomerDetails />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Routes>
        </Suspense>
      </div>
    </AuthProvider>
  );
};

export default App;
