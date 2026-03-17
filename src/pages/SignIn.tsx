import * as React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import SignInForm from "@/components/auth/SignInForm";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const SignIn = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showLogoutMessage, setShowLogoutMessage] = React.useState(false);
  const [logoutReason, setLogoutReason] = React.useState<string | null>(null);

  React.useEffect(() => {
    // Check if user was logged out and show message
    const reason = localStorage.getItem("logoutReason");
    if (reason) {
      setLogoutReason(reason);
      setShowLogoutMessage(true);
      // Clear the logout reason after showing it
      localStorage.removeItem("logoutReason");
    }
  }, []);

  React.useEffect(() => {
    if (user) {
      if (String(user.role).toLowerCase() === 'admin') {
        navigate("/admin/dashboard");
      } else {
        navigate("/forensic-app");
      }
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen min-h-[100dvh] bg-gradient-to-br from-logo-blue/5 to-logo-blue/10 flex items-center justify-center p-4 sm:p-6 font-poppins">
      {/* Back Button */}
      <div className="absolute top-4 left-4 z-10">
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="text-muted-foreground hover:text-foreground hover:bg-logo-blue/10 min-h-[44px] min-w-[44px] px-3 py-2 text-xs sm:text-sm z-20 transition-colors duration-100"
        >
          <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 mr-0 sm:mr-2 flex-shrink-0" />
          <span className="sr-only sm:not-sr-only sm:inline">Back</span>
        </Button>
      </div>

      {showLogoutMessage && (
        <div className="absolute top-20 left-4 right-4 sm:left-6 sm:right-6 z-10">
          <Alert className="border-amber-200 bg-amber-50 shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-800 font-medium">
              {logoutReason === 'inactivity'
                ? "You have been logged out due to inactivity. Please login again"
                : logoutReason === 'session_expired'
                ? "Your session has expired. Please login again"
                : "You have been logged out. Please login again"
              }
            </AlertDescription>
          </Alert>
        </div>
      )}

      <Card className="w-full max-w-sm sm:max-w-lg mx-auto border-2 border-transparent bg-gradient-to-r from-logo-blue/20 via-logo-blue/40 to-logo-blue/20 p-[2px] rounded-lg shadow-2xl shadow-logo-blue/20">
        <div className="bg-card rounded-[6px] h-full w-full">
          <CardHeader className="text-center px-3 pt-3 pb-1 sm:px-8 sm:pt-6 sm:pb-2">
            <div className="flex items-center justify-center mb-2">
              <img
                src="https://cdn.builder.io/api/v1/image/assets%2Ff76c6c8b714542afbf5bc12dc5d88cb4%2F6e1e4f352eb7470183aed315ed8a7ccb?format=webp&width=800&height=1200"
                alt="SkillGo"
                className="h-12 sm:h-14 object-contain"
              />
            </div>
          </CardHeader>

          <CardContent className="px-3 pt-0.5 pb-2 sm:px-8 sm:pt-2 sm:pb-6">
            <SignInForm />
          </CardContent>
        </div>
      </Card>

    </div>
  );
};

export default SignIn;
