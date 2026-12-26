import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import AdminLayout from "../components/layout/AdminLayout";
import Loading from "../components/common/Loading";
import ProtectedRoute from "../components/common/ProtectedRoute";
import LoginPage from "../features/auth/LoginPage";

const DashboardPage = lazy(() => import("../features/dashboard/DashboardPage"));
const OrdersPage = lazy(() => import("../features/orders/OrdersPage"));
const ProductsPage = lazy(() => import("../features/products/ProductsPage"));
const CategoriesPage = lazy(() => import("../features/categories/CategoriesPage"));
const InventoryPage = lazy(() => import("../features/inventory/InventoryPage"));
const CustomersPage = lazy(() => import("../features/customers/CustomersPage"));
const DeliveryPage = lazy(() => import("../features/settings/DeliveryPage"));

function AppRoutes() {
    return (
        <BrowserRouter>
            <Suspense fallback={<Loading fullPage={false} message="Loading..." />}>
                <Routes>
                    <Route path="/login" element={<LoginPage />} />

                    <Route
                        element={
                            <ProtectedRoute>
                                <AdminLayout />
                            </ProtectedRoute>
                        }
                    >
                        <Route index element={<DashboardPage />} />
                        <Route path="orders" element={<OrdersPage />} />
                        <Route path="products" element={<ProductsPage />} />
                        <Route path="categories" element={<CategoriesPage />} />
                        <Route path="inventory" element={<InventoryPage />} />
                        <Route path="customers" element={<CustomersPage />} />
                        <Route path="delivery" element={<DeliveryPage />} />
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Suspense>
        </BrowserRouter>
    );
}

export default AppRoutes;
