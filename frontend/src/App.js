import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";

// Pages
import LandingPage from "@/pages/LandingPage";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import Dashboard from "@/pages/Dashboard";
import PeriodTracker from "@/pages/PeriodTracker";
import PadFlowTracker from "@/pages/PadFlowTracker";
import FoodIntake from "@/pages/FoodIntake";
import PCOSGuidance from "@/pages/PCOSGuidance";
import MoodTracker from "@/pages/MoodTracker";
import ComfortAdvisor from "@/pages/ComfortAdvisor";
import Profile from "@/pages/Profile";
import AdminPanel from "@/pages/AdminPanel";

// Auth Context
import { AuthProvider, useAuth } from "@/context/AuthContext";

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary text-lg">Loading...</div>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

function App() {
  return (
    <AuthProvider>
      <div className="App min-h-screen bg-background">
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/period-tracker" element={<ProtectedRoute><PeriodTracker /></ProtectedRoute>} />
            <Route path="/pad-tracker" element={<ProtectedRoute><PadFlowTracker /></ProtectedRoute>} />
            <Route path="/food-intake" element={<ProtectedRoute><FoodIntake /></ProtectedRoute>} />
            <Route path="/pcos-guidance" element={<ProtectedRoute><PCOSGuidance /></ProtectedRoute>} />
            <Route path="/mood-tracker" element={<ProtectedRoute><MoodTracker /></ProtectedRoute>} />
            <Route path="/comfort" element={<ProtectedRoute><ComfortAdvisor /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute><AdminPanel /></ProtectedRoute>} />
          </Routes>
        </BrowserRouter>
        <Toaster position="top-right" richColors />
      </div>
    </AuthProvider>
  );
}

export default App;
