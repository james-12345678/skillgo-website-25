import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { ArrowRight, Check, Github, Zap } from "lucide-react";
import Footer from "@/components/Footer";
import { WaitingListForm } from "@/components/WaitingListForm";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";

const Index = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-16 sm:py-24 lg:py-32">
        <div className="absolute inset-0 bg-gradient-to-br from-logo-blue/10 via-logo-gold/5 to-cyber-blue/8" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,theme(colors.border)_1px,transparent_1px),linear-gradient(to_bottom,theme(colors.border)_1px,transparent_1px)] bg-[size:6rem_4rem] opacity-10" />

        <div className="container relative mx-auto px-4 sm:px-6">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-4 sm:mb-6">
              <span className="block mb-2">SkillGo:</span>
              <span className="bg-gradient-to-br from-logo-blue to-logo-gold bg-clip-text text-transparent px-2">
                The Evidence Economy
              </span>
            </h1>

            <p className="mx-auto max-w-2xl text-base sm:text-lg text-foreground/90 mb-3 leading-relaxed px-4 sm:px-0 font-light">
              Show Your Skills. Get Discovered by Recruiters in AI era
            </p>
            <p className="mx-auto max-w-2xl text-sm sm:text-base text-foreground/70 mb-8 leading-relaxed px-4 sm:px-0 font-light">
              Built for final-year students and early-career professionals.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 mb-8">
              {user ? (
                <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto items-center">
                  <Button
                    onClick={() => navigate("/forensic-app")}
                    size="lg"
                    className="bg-gradient-to-r from-logo-blue to-logo-gold hover:from-logo-blue/90 hover:to-logo-gold/90 text-white px-8 py-6 text-base font-bold shadow-lg w-full sm:w-auto"
                  >
                    Go to Dashboard
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto items-center">
                  <Button
                    disabled
                    size="lg"
                    className="bg-gradient-to-r from-logo-blue to-logo-gold hover:from-logo-blue/90 hover:to-logo-gold/90 text-white px-8 py-6 text-base font-bold shadow-lg w-full sm:w-auto disabled:opacity-100"
                  >
                    Proof Opens Doors
                  </Button>

                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="border-logo-blue text-logo-blue hover:bg-logo-blue/5 px-8 py-6 text-base font-bold w-full sm:w-auto"
                  >
                    <Link to="/signin" className="flex items-center justify-center">
                      Get started
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                </div>
              )}
            </div>

            <div className="mt-12 max-w-2xl mx-auto">
              <div className="p-8 rounded-lg bg-gradient-to-r from-logo-blue/25 to-logo-gold/25 border-2 border-logo-gold/50 hover:border-logo-gold/70 transition-all">
                <div className="inline-block mb-4 px-3 py-1 bg-gradient-to-r from-logo-blue to-logo-gold rounded-full">
                  <span className="text-sm font-semibold text-white">For Career Mentors</span>
                </div>
                <p className="text-sm sm:text-base text-foreground mb-4 leading-relaxed font-light">
                  Eliminate the Guesswork. See exactly where your mentee is stuck with real-time thought-process data.
                </p>
                <Link
                  to="/become-a-mentor"
                  className="inline-flex items-center justify-center px-6 py-2 bg-gradient-to-r from-logo-blue to-logo-gold hover:from-logo-blue/90 hover:to-logo-gold/90 text-white font-semibold rounded-md transition-all hover:shadow-lg"
                >
                  Become a Mentor
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
                <div className="mt-3 p-2 rounded bg-blue-900/30 border border-blue-900/50">
                  <p className="text-sm text-foreground font-medium">
                    Requirement: <span className="text-blue-600 font-bold">Google AI certified</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Growth Paths Section */}
      <section className="py-16 sm:py-24 bg-white dark:bg-slate-950">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold text-center text-foreground mb-3">
              Choose Your Growth Path
            </h2>
            <p className="text-center text-foreground/60 text-sm mb-12 max-w-2xl mx-auto">
              Whether you want to build evidence on your own or get expert guidance, SkillGo tracks your thinking every step of the way.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10 max-w-4xl mx-auto">
              {/* Card 1 - Self-Paced Track */}
              <Card className="border-2 border-logo-gold/50 bg-gradient-to-r from-logo-blue/25 to-logo-gold/25 overflow-hidden flex flex-col h-full shadow-lg hover:border-logo-gold/70 transition-all">
                <CardContent className="p-6 sm:p-8 flex-1 flex flex-col">
                  <div className="text-center mb-6">
                    <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-2">The Self-Paced Track</h3>
                    <p className="text-xs text-foreground/70 mb-3 font-medium">Independent Evidence</p>
                    <div className="mb-2">
                      <span className="text-xl font-bold text-logo-gold">369 shillings</span>
                    </div>
                    <span className="inline-block text-xs font-semibold text-logo-gold bg-logo-gold/10 px-3 py-1 rounded-full">
                      per project
                    </span>
                  </div>

                  <p className="text-sm text-foreground/80 text-center mb-5 leading-relaxed">Best for those who want to prove their skills independently.</p>

                  <ul className="space-y-1.5 mb-6 flex-1 mx-auto max-w-sm">
                    <li className="flex items-center gap-2">
                      <span className="text-logo-gold font-bold flex-shrink-0 text-base">•</span>
                      <span className="text-foreground/85 text-sm">Verified Thought-Log Dashboard</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-logo-gold font-bold flex-shrink-0 text-base">•</span>
                      <span className="text-foreground/85 text-sm">AI Proficiency Verification</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-logo-gold font-bold flex-shrink-0 text-base">•</span>
                      <span className="text-foreground/85 text-sm">Proof-of-Logic Repository</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-logo-gold font-bold flex-shrink-0 text-base">•</span>
                      <span className="text-foreground/85 text-sm">Shareable Living Portfolio</span>
                    </li>
                  </ul>

                  {user ? (
                    <Button
                      asChild
                      size="md"
                      className="w-full bg-gradient-to-r from-logo-blue to-logo-gold hover:from-logo-blue/90 hover:to-logo-gold/90 text-white font-semibold text-sm py-5"
                    >
                      <Link to="/forensic-app">Start Self-Paced</Link>
                    </Button>
                  ) : (
                    <Button
                      asChild
                      variant="outline"
                      size="md"
                      className="w-full border-logo-gold text-logo-gold hover:bg-logo-gold/5 font-semibold text-sm py-5"
                    >
                      <Link to="/signin">Start Self-Paced</Link>
                    </Button>
                  )}
                </CardContent>
              </Card>

              {/* Card 2 - Guided Track */}
              <Card className="border-2 border-logo-blue/50 bg-gradient-to-r from-logo-blue/25 to-cyber-blue/25 overflow-hidden flex flex-col h-full shadow-lg hover:border-logo-blue/70 transition-all">
                <CardContent className="p-6 sm:p-8 flex-1 flex flex-col">
                  <div className="text-center mb-6">
                    <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-2">The Guided Track</h3>
                    <p className="text-xs text-foreground/70 mb-3 font-medium">Mentored Mastery</p>
                    <div className="mb-2">
                      <span className="text-sm font-semibold text-logo-blue">price depends on the mentor</span>
                    </div>
                  </div>

                  <p className="text-sm text-foreground/80 text-center mb-5 leading-relaxed">Best for those who want expert feedback to accelerate their career.</p>

                  <ul className="space-y-1.5 mb-6 flex-1 mx-auto max-w-sm">
                    <li className="flex items-center gap-2">
                      <span className="text-logo-blue font-bold flex-shrink-0 text-base">•</span>
                      <span className="text-foreground/85 text-sm">Verified Thought-Log Dashboard</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-logo-blue font-bold flex-shrink-0 text-base">•</span>
                      <span className="text-foreground/85 text-sm">AI Proficiency Verification</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-logo-blue font-bold flex-shrink-0 text-base">•</span>
                      <span className="text-foreground/85 text-sm">Proof-of-Logic Repository</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-logo-blue font-bold flex-shrink-0 text-base">•</span>
                      <span className="text-foreground/85 text-sm">Shareable Living Portfolio</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-logo-blue font-bold flex-shrink-0 text-base">•</span>
                      <span className="text-foreground/85 text-sm">1-on-1 Career Mentorship</span>
                    </li>
                  </ul>

                  <Button
                    asChild
                    size="md"
                    className="w-full bg-gradient-to-r from-logo-blue to-logo-gold hover:from-logo-blue/90 hover:to-logo-gold/90 text-white font-semibold text-sm py-5"
                  >
                    <Link to="/verified-mentors">Choose from verified mentors</Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works - Compact Section */}
      <section className="py-12 sm:py-16 bg-gradient-to-br from-logo-blue/5 to-logo-gold/5">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-foreground mb-10">
              How It Works
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Work */}
              <div className="text-center">
                <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4">
                  <div className="w-full h-full bg-gradient-to-br from-logo-blue to-logo-gold rounded-full flex items-center justify-center shadow-lg">
                    <Github className="h-7 w-7 text-white" />
                  </div>
                </div>
                <h3 className="text-base font-bold text-foreground mb-2">Work</h3>
                <p className="text-sm text-foreground/70">Build using your AI tools.</p>
              </div>

              {/* Verify */}
              <div className="text-center">
                <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4">
                  <div className="w-full h-full bg-gradient-to-br from-logo-blue to-cyber-blue rounded-full flex items-center justify-center shadow-lg">
                    <Check className="h-7 w-7 text-white" />
                  </div>
                </div>
                <h3 className="text-base font-bold text-foreground mb-2">Verify</h3>
                <p className="text-sm text-foreground/70">Our engine audits your logic, not just your output.</p>
              </div>

              {/* Succeed */}
              <div className="text-center">
                <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4">
                  <div className="w-full h-full bg-gradient-to-br from-cyber-blue to-electric-gold rounded-full flex items-center justify-center shadow-lg">
                    <Zap className="h-7 w-7 text-white" />
                  </div>
                </div>
                <h3 className="text-base font-bold text-foreground mb-2">Succeed</h3>
                <p className="text-sm text-foreground/70">Share your Evidence Link with recruiters.</p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Why SkillGo - Quick Facts */}
      <section className="py-12 sm:py-16 bg-white dark:bg-slate-950">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-foreground mb-10">
              Why Choose SkillGo
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-5 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 text-center">
                <h3 className="font-bold text-foreground mb-2">Zero Hallucinations</h3>
                <p className="text-sm text-foreground/70">Authentic evidence of human-AI collaboration that employers trust.</p>
              </div>
              <div className="p-5 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 text-center">
                <h3 className="font-bold text-foreground mb-2">Build for what employers expect</h3>
                <p className="text-sm text-foreground/70">SkillGo is tailored to make you job fit</p>
              </div>
              <div className="p-5 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 text-center">
                <h3 className="font-bold text-foreground mb-2">The Anti-Static CV</h3>
                <p className="text-sm text-foreground/70">Your portfolio updates automatically every time you solve a problem.</p>
              </div>
              <div className="p-5 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 text-center">
                <h3 className="font-bold text-foreground mb-2">Built on Execution</h3>
                <p className="text-sm text-foreground/70">Progress is measured through actual work</p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Image Showcase Section */}
      <section className="py-16 sm:py-24 bg-gradient-to-br from-logo-blue/5 to-logo-gold/5">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-foreground mb-12">
              See SkillGo in Action
            </h2>

            {/* Image Placeholder Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="rounded-lg h-48 sm:h-64 overflow-hidden">
                <img
                  src="https://cdn.builder.io/api/v1/image/assets%2Fa8248156080b48459a332d26e8ec1c3d%2Fe88bc0f123cc41588f2f0a69a0ab5c4d?format=webp&width=800&height=1200"
                  alt="Why Choose SkillGo - Key features display"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="rounded-lg h-48 sm:h-64 overflow-hidden">
                <img
                  src="https://cdn.builder.io/api/v1/image/assets%2Fa8248156080b48459a332d26e8ec1c3d%2F734db10b93e84855821da5f7cb8cc749?format=webp&width=800&height=1200"
                  alt="Team collaboration with Evolving CV and AI features"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="mt-10 text-center">
              {user ? (
                <Button
                  asChild
                  size="lg"
                  className="bg-gradient-to-r from-logo-blue to-logo-gold hover:from-logo-blue/90 hover:to-logo-gold/90 text-white px-8 py-6 text-base font-bold shadow-lg w-full sm:w-auto"
                >
                  <Link to="/forensic-app" className="flex items-center justify-center">
                    Stop Claiming. Start Proving.
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              ) : (
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="border-logo-blue text-logo-blue hover:bg-logo-blue/5 px-8 py-6 text-base font-bold w-full sm:w-auto"
                >
                  <Link to="/signin" className="flex items-center justify-center">
                    Stop Claiming. Start Proving.
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Index;
