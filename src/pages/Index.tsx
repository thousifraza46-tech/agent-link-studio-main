import { useState } from "react";
import { Hero } from "@/components/Hero";
import { PlanCard, PlanType } from "@/components/PlanCard";
import { PlanModal } from "@/components/PlanModal";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanType | null>(null);

  const scrollToPlans = () => {
    const plansSection = document.getElementById("plans");
    plansSection?.scrollIntoView({ behavior: "smooth" });
  };

  const handlePlanSelect = (plan: PlanType) => {
    setSelectedPlan(plan);
    setIsModalOpen(true);
  };

  const handleSubmit = (data: { companyName: string; companyDomain: string; websiteUrl: string; plan: PlanType }) => {
    // Generate a simple link ID
    const linkId = Math.random().toString(36).substring(2, 10);
    
    // Navigate to success page with data
    navigate("/success", { 
      state: { 
        linkId, 
        plan: data.plan,
        companyName: data.companyName,
        companyDomain: data.companyDomain,
        websiteUrl: data.websiteUrl,
      }
    });
  };

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-background/80 backdrop-blur-lg border-b z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            AI Agents
          </div>
          <div className="flex gap-6 items-center">
            <a href="#plans" className="text-sm font-medium hover:text-primary transition-colors">
              Pricing
            </a>
            <a href="#features" className="text-sm font-medium hover:text-primary transition-colors">
              Features
            </a>
            <a
              onClick={() => navigate("/policies")}
              className="text-sm font-medium hover:text-primary transition-colors cursor-pointer"
            >
              Upload Policies
            </a>
            <a href="#contact" className="text-sm font-medium hover:text-primary transition-colors">
              Contact
            </a>
          </div>
        </div>
      </nav>

      <div className="pt-16">
        {/* Hero Section */}
        <Hero onGetStarted={scrollToPlans} />

        {/* Pricing Section */}
        <section id="plans" className="py-24 bg-background">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-4xl sm:text-5xl font-bold mb-4">
                Choose Your Plan
              </h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Select the perfect plan for your organization. All plans include instant setup and 24/7 support.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
              <PlanCard
                plan="basic"
                price="Free"
                features={["Knowledge-base Chatbot", "Basic Analytics", "Email Support"]}
                buttonText="Create Free Link"
                onSelect={handlePlanSelect}
              />
              
              <PlanCard
                plan="intermediate"
                price="₹599"
                features={[
                  "Knowledge-base Chatbot",
                  "Task Agent",
                  "Advanced Analytics",
                  "Priority Support",
                ]}
                buttonText="Buy & Create Link"
                onSelect={handlePlanSelect}
                featured
              />
              
              <PlanCard
                plan="professional"
                price="₹1999"
                features={[
                  "Reception Agent",
                  "Meeting Scheduler",
                  "Task Agent",
                  "Knowledge Agent",
                  "Full Analytics Suite",
                  "Dedicated Support",
                ]}
                buttonText="Buy & Create Link"
                onSelect={handlePlanSelect}
              />
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-24 bg-gradient-subtle">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-4xl font-bold mb-16">Why Choose Our AI Agents?</h2>
            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              <div className="p-6">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">⚡</span>
                </div>
                <h3 className="text-xl font-bold mb-2">Instant Setup</h3>
                <p className="text-muted-foreground">Deploy AI agents in minutes, not hours</p>
              </div>
              <div className="p-6">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">🔒</span>
                </div>
                <h3 className="text-xl font-bold mb-2">Enterprise Security</h3>
                <p className="text-muted-foreground">Bank-level encryption and compliance</p>
              </div>
              <div className="p-6">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">📊</span>
                </div>
                <h3 className="text-xl font-bold mb-2">Analytics Dashboard</h3>
                <p className="text-muted-foreground">Track usage and performance metrics</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <PlanModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        selectedPlan={selectedPlan}
        onSubmit={handleSubmit}
      />
    </div>
  );
};

export default Index;
