import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import Footer from "@/components/Footer";
import BackButton from "@/components/BackButton";
import { ArrowRight } from "lucide-react";

const BecomeMentor = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    specialization: "",
    experience: "",
    chargesPerMonth: "",
  });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Send form data to backend
    console.log("Mentor form submitted:", formData);
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Back Button */}
      <div className="container mx-auto px-4 pt-6">
        <BackButton fallbackPath="/forensic-app" />
      </div>

      {/* Form Section */}
      <section className="py-12 sm:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-xl mx-auto">
            <div className="mb-8 text-center">
              <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">
                Become a Mentor
              </h1>
              <p className="text-sm sm:text-base text-foreground/70">
                Guide the next generation of AI professionals and earn while making an impact
              </p>
            </div>

            {submitted ? (
              <div className="text-center p-8 sm:p-10 rounded-lg bg-logo-blue/5 dark:bg-logo-blue/10 border border-logo-blue/20">
                <h2 className="text-xl font-bold text-foreground mb-3">Thank You!</h2>
                <p className="text-sm text-foreground/70 mb-6">
                  We've received your application. Our team will review it and get back to you soon.
                </p>
                <Button
                  asChild
                  size="sm"
                  className="bg-gradient-to-r from-logo-blue to-logo-gold hover:from-logo-blue/90 hover:to-logo-gold/90 text-white text-xs"
                >
                  <Link to="/forensic-app">Return to Dashboard</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-sm font-semibold bg-gradient-to-r from-logo-blue to-logo-gold bg-clip-text text-transparent block">
                    Full Name
                  </label>
                  <Input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Your full name"
                    required
                    className="w-full text-sm h-10 bg-background border border-logo-gold/30 focus:border-logo-gold/60 focus-visible:ring-logo-gold/20"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold bg-gradient-to-r from-logo-blue to-logo-gold bg-clip-text text-transparent block">
                    Email Address
                  </label>
                  <Input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="your.email@example.com"
                    required
                    className="w-full text-sm h-10 bg-background border border-logo-gold/30 focus:border-logo-gold/60 focus-visible:ring-logo-gold/20"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold bg-gradient-to-r from-logo-blue to-logo-gold bg-clip-text text-transparent block">
                    Specialization
                  </label>
                  <Input
                    type="text"
                    name="specialization"
                    value={formData.specialization}
                    onChange={handleChange}
                    placeholder="e.g., AI, Machine Learning"
                    required
                    className="w-full text-sm h-10 bg-background border border-logo-gold/30 focus:border-logo-gold/60 focus-visible:ring-logo-gold/20"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold bg-gradient-to-r from-logo-blue to-logo-gold bg-clip-text text-transparent block">
                    Years of Experience & Background
                  </label>
                  <Textarea
                    name="experience"
                    value={formData.experience}
                    onChange={handleChange}
                    placeholder="e.g., 8+ years in software engineering, worked at leading tech companies..."
                    required
                    className="w-full text-sm resize-none min-h-[100px] bg-background border border-logo-gold/30 focus:border-logo-gold/60 focus-visible:ring-logo-gold/20"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold bg-gradient-to-r from-logo-blue to-logo-gold bg-clip-text text-transparent block">
                    Charges per Month ($)
                  </label>
                  <Input
                    type="number"
                    name="chargesPerMonth"
                    value={formData.chargesPerMonth}
                    onChange={handleChange}
                    placeholder="e.g., 100"
                    min="0"
                    step="0.01"
                    required
                    className="w-full text-sm h-10 bg-background border border-logo-gold/30 focus:border-logo-gold/60 focus-visible:ring-logo-gold/20"
                  />
                </div>

                <Button
                  type="submit"
                  disabled
                  className="w-full bg-gradient-to-r from-logo-blue to-logo-gold text-white font-semibold h-10 mt-6 cursor-not-allowed opacity-60"
                >
                  Coming Soon
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default BecomeMentor;
