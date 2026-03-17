import * as React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

interface PageHeaderProps {
  showBackButton?: boolean;
  backPath?: string;
  className?: string;
}

const PageHeader: React.FC<PageHeaderProps> = ({ 
  showBackButton = true, 
  backPath,
  className = "" 
}) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (backPath) {
      navigate(backPath);
    } else {
      navigate(-1);
    }
  };

  const handleLogoClick = () => {
    navigate("/");
  };

  return (
    <div className={`w-full flex justify-between items-center p-4 bg-background/80 backdrop-blur-sm border-b border-border/50 ${className}`}>
      {/* Back Button */}
      {showBackButton ? (
        <Button
          variant="ghost"
          onClick={handleBack}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      ) : (
        <div /> // Empty div to maintain layout
      )}
      
      {/* SkillGo Logo */}
      <div
        onClick={handleLogoClick}
        className="cursor-pointer hover:opacity-80 transition-opacity px-1"
      >
        <img
          src="https://cdn.builder.io/api/v1/image/assets%2F938dffe78d8d46bb90ad8da11c848644%2F0355a628354a4d82949e28a66c6aba43?format=webp&width=800&height=1200"
          alt="SkillGo"
          className="h-12 sm:h-14 object-contain"
        />
      </div>

      {/* Empty space for balance */}
      <div className="w-[80px]" /> {/* Approximately same width as back button */}
    </div>
  );
};

export default PageHeader;
