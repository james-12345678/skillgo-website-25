import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="bg-foreground/5 border-t border-foreground/10 py-12">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <p className="text-foreground font-semibold mb-4">© 2026 SkillGo.</p>
            <p className="text-foreground/70 mb-6">Verified AI proficiency for the skills-first economy.</p>
          </div>
          
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
            <Link to="/company/about" className="text-sm sm:text-base text-foreground/70 hover:text-foreground transition-colors">
              About
            </Link>
            <Link to="/mission" className="text-sm sm:text-base text-foreground/70 hover:text-foreground transition-colors">
              Mission
            </Link>
            <Link to="/vision" className="text-sm sm:text-base text-foreground/70 hover:text-foreground transition-colors">
              Vision
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
