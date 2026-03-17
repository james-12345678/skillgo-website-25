import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Home,
  Building2,
  Mail,
  Menu
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import { WaitingListForm } from "@/components/WaitingListForm";

interface PublicNavigationProps {
  onToggleSidebar?: () => void;
}

const PublicNavigation = ({ onToggleSidebar }: PublicNavigationProps) => {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const publicNavItems = [
    { name: "Home", href: "/marketing", icon: Home },
    { name: "About", href: "/company/about", icon: Building2 },
    { name: "Contact", href: "/contact", icon: Mail },
  ];

  return (
    <nav className="sticky top-0 z-30 w-full border-b bg-background/95 backdrop-blur-md">
      <div className="w-full px-4 sm:px-6">
        <div className="flex h-14 sm:h-16 items-center justify-between">
          {/* Mobile Sidebar Toggle - Integrated into Nav */}
          <div className="md:hidden flex items-center pr-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleSidebar}
              className="text-logo-blue hover:bg-logo-blue/5"
              aria-label="Toggle menu"
            >
              <Menu className="h-6 w-6" />
            </Button>
          </div>

          {/* Logo Section */}
          <Link to="/marketing" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <img
              src="https://cdn.builder.io/api/v1/image/assets%2F938dffe78d8d46bb90ad8da11c848644%2F0355a628354a4d82949e28a66c6aba43?format=webp&width=800&height=1200"
              alt="SkillGo"
              className="h-12 sm:h-14 object-contain"
            />
          </Link>

          {/* Desktop Navigation Items */}
          <div className="hidden md:flex items-center gap-1 lg:gap-4 mx-4">
            {publicNavItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-200 ${
                    active
                      ? "bg-logo-blue/10 text-logo-blue font-bold"
                      : "text-foreground/70 hover:text-foreground hover:bg-muted/50"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-sm font-medium">{item.name}</span>
                </Link>
              );
            })}
          </div>

          <div className="flex-1 md:hidden" />

          <div className="flex items-center gap-1.5 sm:gap-3">
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-logo-blue text-logo-blue hover:bg-logo-blue/5 text-[12px] sm:text-sm px-3 sm:px-4 font-bold h-9 sm:h-10"
                >
                  Join our community
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <WaitingListForm
                  title="Join our Community"
                  description="Join our community to receive updates and get early access to features."
                />
              </DialogContent>
            </Dialog>

          </div>
        </div>
      </div>
    </nav>
  );
};

export default PublicNavigation;
