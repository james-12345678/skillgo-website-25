import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import DashboardLayout from "@/components/DashboardLayout";
import PublicLayout from "@/components/PublicLayout";

// Lazy load dashboard components for faster initial load
const MyForensicAuditor = lazy(() => import("./pages/dashboard/MyForensicAuditor"));
const Projects = lazy(() => import("./pages/dashboard/Projects"));
const Portfolio = lazy(() => import("./pages/dashboard/Portfolio"));
const CompletedTasks = lazy(() => import("./pages/dashboard/CompletedTasks"));
const Settings = lazy(() => import("./pages/dashboard/Settings"));
const EducationExperience = lazy(() => import("./pages/dashboard/EducationExperience"));

import Index from "./pages/Index";
import AboutUs from "./pages/AboutUs";
import VisionMission from "./pages/VisionMission";
import ContactUs from "./pages/ContactUs";
import Verification from "./pages/Verification";
import PlaceholderPage from "./pages/PlaceholderPage";
import BecomeMentor from "./pages/BecomeMentor";
import VerifiedMentors from "./pages/VerifiedMentors";
import NotFound from "./pages/NotFound";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import SignUpSuccess from "./pages/SignUpSuccess";
import ConfirmEmail from "./pages/ConfirmEmail";
import AdminDashboard from "./pages/admin/Dashboard";
import { Toaster } from "@/components/ui/sonner";
import { Toaster as UIToaster } from "@/components/ui/toaster";

const queryClient = new QueryClient();

// Helper to wrap pages with PublicLayout for marketing routes
const withPublicLayout = (Component: React.ComponentType<any>) => (
  <PublicLayout>
    <Component />
  </PublicLayout>
);

const AppRoutes = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 rounded-full animate-spin bg-gradient-to-r from-logo-blue to-logo-gold p-0.5">
          <div className="w-full h-full bg-background rounded-full"></div>
        </div>
      </div>
    );
  }

  // Consolidated routes for both authenticated and non-authenticated users
  return (
    <Routes>
      {/* Marketing routes wrapped with PublicLayout - redirect to dashboard if logged in */}
      <Route path="/" element={
        user ? (
          <Navigate to={String(user.role).toLowerCase() === 'admin' ? "/admin/dashboard" : "/forensic-app"} replace />
        ) : (
          withPublicLayout(Index)
        )
      } />

      {/* Authentication pages */}
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/signup-success" element={<SignUpSuccess />} />
      <Route path="/confirm-email" element={<ConfirmEmail />} />

      {/* Legacy login route redirects to signin for backward compatibility */}
      <Route path="/login" element={<Navigate to="/signin" replace />} />

      {/* Dashboard redirect for compatibility */}
      <Route path="/dashboard" element={
        String(user?.role).toLowerCase() === 'admin'
          ? <Navigate to="/admin/dashboard" replace />
          : <Navigate to="/forensic-app" replace />
      } />
      <Route path="/dashboard/*" element={
        String(user?.role).toLowerCase() === 'admin'
          ? <Navigate to="/admin/dashboard" replace />
          : <Navigate to="/forensic-app" replace />
      } />

      {/* Train Your Forensic Auditor app - conditional access based on authentication */}
      {user && String(user.role).toLowerCase() !== 'admin' ? (
        <Route
          path="/forensic-app/*"
          element={
            <DashboardLayout>
              <Suspense fallback={
                <div className="flex items-center justify-center min-h-[50vh]">
                  <div className="w-8 h-8 rounded-full animate-spin bg-gradient-to-r from-logo-blue to-logo-gold p-0.5">
                    <div className="w-full h-full bg-background rounded-full"></div>
                  </div>
                </div>
              }>
                <Routes>
                  <Route path="/" element={<MyForensicAuditor />} />
                  <Route path="projects" element={<Projects />} />
                  <Route path="portfolio" element={<Portfolio />} />
                  <Route path="education" element={<Navigate to="/forensic-app/resume" replace />} />
                  <Route path="experience" element={<Navigate to="/forensic-app/resume" replace />} />
                  <Route path="resume" element={<EducationExperience />} />
                  <Route path="completed-tasks" element={<CompletedTasks />} />
                  <Route path="settings" element={<Settings />} />
                </Routes>
              </Suspense>
            </DashboardLayout>
          }
        />
      ) : null}

      {/* Redirect unauthenticated users accessing any /forensic-app/* route to signin */}
      {!user && <Route path="/forensic-app/*" element={<Navigate to="/signin" replace />} />}

      {/* Redirect admin users accessing /forensic-app/* to admin dashboard */}
      {String(user?.role).toLowerCase() === 'admin' && <Route path="/forensic-app/*" element={<Navigate to="/admin/dashboard" replace />} />}

      {/* Marketing routes - accessible to all users */}
      <Route path="/marketing" element={withPublicLayout(Index)} />
      <Route path="/company/about" element={withPublicLayout(AboutUs)} />
      <Route path="/company/vision" element={withPublicLayout(VisionMission)} />
      <Route path="/mission" element={withPublicLayout(VisionMission)} />
      <Route path="/vision" element={withPublicLayout(VisionMission)} />
      <Route path="/contact" element={withPublicLayout(ContactUs)} />
      <Route path="/verification" element={withPublicLayout(Verification)} />
      <Route path="/become-a-mentor" element={withPublicLayout(BecomeMentor)} />
      <Route path="/verified-mentors" element={withPublicLayout(VerifiedMentors)} />

      {/* Blog Pages */}
      <Route
        path="/blog/future-of-personal-ai"
        element={
          <PublicLayout>
            <PlaceholderPage
              title="The Future of Personal AI"
              description="Why owning your AI skills matters more than renting AI tools from big tech companies."
            />
          </PublicLayout>
        }
      />
      <Route
        path="/blog/education-revolution"
        element={
          <PublicLayout>
            <PlaceholderPage
              title="Education Revolution"
              description="How AI skills are transforming careers and making learning truly personalized."
            />
          </PublicLayout>
        }
      />
      <Route
        path="/blog/enterprise-intelligence"
        element={
          <PublicLayout>
            <PlaceholderPage
              title="Enterprise Intelligence"
              description="How organizations can embody their vision and culture through AI proficiency."
            />
          </PublicLayout>
        }
      />

      {/* Legal Pages */}
      <Route
        path="/terms"
        element={
          <PublicLayout>
            <PlaceholderPage
              title="Terms of Service"
              description="Legal terms for using SkillGo services."
            />
          </PublicLayout>
        }
      />
      <Route
        path="/privacy"
        element={
          <PublicLayout>
            <PlaceholderPage
              title="Privacy Policy"
              description="How we protect and handle your personal and skill data."
            />
          </PublicLayout>
        }
      />

      {/* Admin Pages */}
      <Route path="/admin/login" element={<Navigate to="/signin" replace />} />
      <Route
        path="/admin/dashboard"
        element={
          String(user?.role).toLowerCase() === 'admin' ? (
            <AdminDashboard />
          ) : (
            <Navigate to="/signin" replace />
          )
        }
      />

      {/* Catch-all */}
      <Route path="*" element={withPublicLayout(NotFound)} />
    </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <UIToaster />
        <Toaster />
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
