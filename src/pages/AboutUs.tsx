import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Footer from "@/components/Footer";
import BackButton from "@/components/BackButton";
import {
  CheckCircle,
  Zap,
  Shield,
  TrendingUp,
  ArrowRight,
  Target,
  Award,
  Lock,
} from "lucide-react";

const AboutUs = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Back Button */}
      <div className="container mx-auto px-4 pt-6">
        <BackButton fallbackPath="/" />
      </div>

      {/* Hero Section */}
      <section className="py-16 sm:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center rounded-full border bg-background/60 px-4 py-2 text-sm font-medium text-foreground/80 backdrop-blur-sm mb-6">
              <Zap className="mr-2 h-4 w-4 text-logo-blue" />
              About SkillGo
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight mb-6">
              <span className="bg-gradient-to-br from-logo-blue to-logo-gold bg-clip-text text-transparent">
                Learn AI by Doing.
              </span>
              <br />
              <span className="text-foreground">Prove It.</span>
            </h1>

            <p className="mx-auto max-w-2xl text-base text-muted-foreground mb-8 leading-relaxed font-light">
              We bridge the gap between your degree and the workplace. We turn your daily work into a verified trail of competence.
            </p>

            <Button
              asChild
              size="lg"
              className="bg-gradient-to-r from-logo-blue to-logo-gold hover:from-logo-blue/90 hover:to-logo-gold/90 text-white border-none px-8 py-6 text-base font-bold shadow-2xl hover:shadow-3xl hover:scale-105 transition-all duration-300"
            >
              <Link to="/signin" className="flex items-center">
                Get Verified Now
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* The Problem We Solve */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-center text-foreground mb-12">
              Education + AI Proficiency
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="p-8 rounded-lg bg-red-50/50 border border-red-200/30 dark:bg-red-950/20 dark:border-red-800/30">
                <div className="flex items-start gap-4">
                  <div className="text-3xl">❌</div>
                  <div>
                    <h3 className="text-xl font-bold text-foreground mb-3">The Problem</h3>
                    <p className="text-foreground/70 leading-relaxed">
                      Recruiters are ignoring 'AI-fluent' claims. Without proof, your skill is just another bullet point they don't trust.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-8 rounded-lg bg-logo-gold/10 border border-logo-gold/30 dark:bg-logo-gold/20 dark:border-logo-gold/30">
                <div className="flex items-start gap-4">
                  <div className="text-3xl">✅</div>
                  <div>
                    <h3 className="text-xl font-bold text-foreground mb-3">Our Solution</h3>
                    <p className="text-foreground/70 leading-relaxed">
                      SkillGo turns your workflow into a high-trust Evidence Log. We bridge the gap between academic theory and AI execution.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Values */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-center text-foreground mb-12">
              What We Stand For
            </h2>

            <div className="flex justify-center">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl">
              <Card className="border-0 bg-background shadow-lg hover:shadow-xl transition-all duration-300">
                <CardContent className="p-8 text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-logo-blue/20 to-logo-blue/40 mb-6">
                    <CheckCircle className="h-8 w-8 text-logo-blue" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">Execution is the New Credential</h3>
                  <p className="text-foreground/70">
                    Stop telling recruiters what you can do. Show them the logic of what you've already done.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-0 bg-background shadow-lg hover:shadow-xl transition-all duration-300">
                <CardContent className="p-8 text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-logo-blue/20 to-logo-blue/40 mb-6">
                    <Zap className="h-8 w-8 text-logo-blue" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">Audit, Don't Test</h3>
                  <p className="text-foreground/70">
                    No more outdated certifications. We verify your skills in real-time as you use your favorite AI tools.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-0 bg-background shadow-lg hover:shadow-xl transition-all duration-300">
                <CardContent className="p-8 text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-cyber-blue/20 to-cyber-blue/40 mb-6">
                    <Lock className="h-8 w-8 text-cyber-blue" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">Thought-Process Transparency</h3>
                  <p className="text-foreground/70">
                    You own your data. Our dashboard audits your logic and patterns, giving you full control over what evidence goes public.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-0 bg-background shadow-lg hover:shadow-xl transition-all duration-300">
                <CardContent className="p-8 text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-logo-gold/20 to-logo-gold/40 mb-6">
                    <TrendingUp className="h-8 w-8 text-logo-gold" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">Always Evolving</h3>
                  <p className="text-foreground/70">
                    Your Evolving CV updates as AI and your skills evolve.
                  </p>
                </CardContent>
              </Card>
            </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission Link Section */}
      <section className="py-16 bg-gradient-to-br from-logo-blue/5 to-logo-gold/5">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-2xl font-bold mb-4 text-foreground">
              Where We're Headed
            </h2>
            <p className="text-lg text-foreground/70 mb-8">
              Moving toward a Skills-First World. We are providing the infrastructure where your ability to think and is your greatest asset.
            </p>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-2 border-logo-blue text-logo-blue hover:bg-logo-blue/10 px-8 py-6 text-base font-semibold hover:scale-105 transition-all duration-300"
            >
              <Link to="/company/vision" className="flex items-center">
                Our Vision & Mission
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-background border-t border-border">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-6 text-foreground">
              Ready to Get Verified?
            </h2>
            <p className="text-lg text-foreground/70 mb-8">
              Stop Hallucinating on your CV. Start building your Evidence Log today.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
              asChild
              size="lg"
              className="bg-gradient-to-r from-logo-blue to-logo-gold hover:from-logo-blue/90 hover:to-logo-gold/90 text-white border-none px-8 py-6 text-base font-bold shadow-2xl hover:shadow-3xl hover:scale-105 transition-all duration-300"
            >
                <Link to="/signin" className="flex items-center">
                  Start Your Journey
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-2 border-logo-blue text-logo-blue hover:bg-logo-blue/10 px-8 py-6 text-base font-semibold hover:scale-105 transition-all duration-300"
              >
                <Link to="/contact">Contact Us</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AboutUs;
