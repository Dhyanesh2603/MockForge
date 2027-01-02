import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import HomePage from "../pages/HomePage";
import LoginPage from "../pages/auth/LoginPage";
import DashboardPage from "../pages/dashboard/DashboardPage";
import CreateInterviewPage from "../pages/interviews/CreateInterviewPage";
import InterviewDetailsPage from "../pages/interviews/InterviewDetailsPage";
import ResultPage from "../pages/results/ResultPage";
import ProtectedRoute from "../components/ProtectedRoute";

import ClashLobbyPage from "../pages/clash/ClashLobbyPage";
import ClashWaitingRoomPage from "../pages/clash/ClashWaitingRoomPage";
import ClashMatchPage from "../pages/clash/ClashMatchPage";
import ClashResultPage from "../pages/clash/ClashResultPage";

import CreateCodingRoundPage from "../pages/coding/CreateCodingRoundPage";
import CodingArenaPage from "../pages/coding/CodingArenaPage";

import AdaptiveInterviewPage from "../pages/interviews/AdaptiveInterviewPage";
import AnalyticsDashboardPage from "../pages/dashboard/AnalyticsDashboardPage";

function RouteTitleUpdater() {
  const { pathname } = useLocation();

  useEffect(() => {
    const titleMap = [
      { match: (p) => p === "/", title: "MockForge — Technical Interviews & Coding Arena" },
      { match: (p) => p === "/login", title: "Sign In | MockForge" },
      { match: (p) => p === "/dashboard", title: "Dashboard | MockForge" },
      { match: (p) => p === "/create-interview", title: "New Mock Interview | MockForge" },
      { match: (p) => p.startsWith("/interviews/"), title: "Interview Session | MockForge" },
      { match: (p) => p.startsWith("/results/"), title: "Interview Report | MockForge" },
      { match: (p) => p.startsWith("/adaptive"), title: "Adaptive Practice | MockForge" },
      { match: (p) => p === "/analytics", title: "Analytics | MockForge" },
      { match: (p) => p === "/coding/new", title: "Configure Coding Round | MockForge" },
      { match: (p) => p.startsWith("/coding/"), title: "Coding Arena | MockForge" },
      { match: (p) => p.startsWith("/clash"), title: "1v1 Clash | MockForge" },
    ];
    const found = titleMap.find((entry) => entry.match(pathname));
    document.title = found ? found.title : "MockForge";
  }, [pathname]);

  return null;
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <RouteTitleUpdater />
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Protected routes */}
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/create-interview" element={<ProtectedRoute><CreateInterviewPage /></ProtectedRoute>} />
        <Route path="/interviews/:id" element={<ProtectedRoute><InterviewDetailsPage /></ProtectedRoute>} />
        <Route path="/results/:interviewId" element={<ProtectedRoute><ResultPage /></ProtectedRoute>} />

        {/* Adaptive Practice Route (Open Practice Mode) */}
        <Route path="/adaptive" element={<AdaptiveInterviewPage />} />
        <Route path="/analytics" element={<ProtectedRoute><AnalyticsDashboardPage /></ProtectedRoute>} />

        {/* 1v1 Clash Routes (Protected) */}
        <Route path="/clash" element={<ProtectedRoute><ClashLobbyPage /></ProtectedRoute>} />
        <Route path="/clash/room/:roomCode" element={<ProtectedRoute><ClashWaitingRoomPage /></ProtectedRoute>} />
        <Route path="/clash/match/:roomCode" element={<ProtectedRoute><ClashMatchPage /></ProtectedRoute>} />
        <Route path="/clash/results/:roomCode" element={<ProtectedRoute><ClashResultPage /></ProtectedRoute>} />

        {/* Dedicated Coding Round Routes (Open Practice Mode) */}
        <Route path="/coding" element={<Navigate to="/coding/new" replace />} />
        <Route path="/coding/new" element={<CreateCodingRoundPage />} />
        <Route path="/coding/:id" element={<CodingArenaPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;
