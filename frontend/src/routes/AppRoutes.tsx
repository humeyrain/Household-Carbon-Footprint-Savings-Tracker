import { GoalsPage } from "../pages/GoalsPage";
import { WeatherPage } from "../pages/WeatherPage";
import { AdvicePage } from "../pages/AdvicePage";
import { DashboardPage } from "../pages/DashboardPage";
import { ReportsPage } from "../pages/ReportsPage";
import { ComparisonPage } from "../pages/ComparisonPage";
import { HouseholdPage } from "../pages/HouseholdPage";
import { ConsumptionPage } from "../pages/ConsumptionPage";
import { AuthenticatedLayout } from "../components/AuthenticatedLayout";
import { LoginPage } from "../pages/LoginPage";
import { RegisterPage } from "../pages/RegisterPage";
import "../pages/AuthPages.css";

import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import App from "../App";

import { ProtectedRoute } from "./ProtectedRoute";
import { GuestRoute } from "./GuestRoute";
import { PlaceholderPage } from "../pages/PlaceholderPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      <Route element={<GuestRoute />}>
        <Route
          path="/login"
          element={
            <LoginPage />
          }
        />

        <Route
          path="/register"
          element={
            <RegisterPage />
          }
        />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AuthenticatedLayout />}>
        <Route
          path="/dashboard"
          element={
            <DashboardPage />
          }
        />

        <Route
          path="/household"
          element={
            <HouseholdPage />
          }
        />

        <Route
          path="/consumption"
          element={
            <ConsumptionPage />
          }
        />

        <Route
          path="/reports"
          element={
            <ReportsPage />
          }
        />

        <Route
          path="/comparison"
          element={
            <ComparisonPage />
          }
        />

        <Route
          path="/weather"
          element={
            <WeatherPage />
          }
        />

        <Route
          path="/advice"
          element={
            <AdvicePage />
          }
        />

        <Route
          path="/goals"
          element={
            <GoalsPage />
          }
        />
        </Route>
      </Route>

      {import.meta.env.DEV && (
        <Route
          path="/system-check"
          element={<App />}
        />
      )}

      <Route
        path="*"
        element={
          <PlaceholderPage
            title="404 - Sayfa Bulunamadi"
            description="Aradiginiz sayfa mevcut degil."
          />
        }
      />
    </Routes>
  );
}






