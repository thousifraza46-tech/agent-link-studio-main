import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PlanType } from "./PlanCard";
import { toast } from "sonner";
import { Link2, Loader2 } from "lucide-react";

interface PlanModalProps {
  open: boolean;
  onClose: () => void;
  selectedPlan: PlanType | null;
  onSubmit: (data: { companyName: string; companyDomain: string; websiteUrl: string; plan: PlanType }) => void;
}

export const PlanModal = ({ open, onClose, selectedPlan, onSubmit }: PlanModalProps) => {
  const [companyName, setCompanyName] = useState("");
  const [companyDomain, setCompanyDomain] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isIndexingUrl, setIsIndexingUrl] = useState(false);

  const planNames = {
    basic: "Basic",
    intermediate: "Intermediate",
    professional: "Professional",
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedPlan) return;

    setIsLoading(true);

    // Index website URL if provided
    if (websiteUrl.trim()) {
      setIsIndexingUrl(true);
      try {
        const response = await fetch('http://localhost:8000/api/index-website', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: websiteUrl, max_pages: 10 }),
        });
        
        if (!response.ok) {
          throw new Error('Failed to index website');
        }
        
        const data = await response.json();
        toast.success(`Website indexed successfully! (${data.pages_indexed || 0} pages)`);
      } catch (error) {
        console.error('Error indexing website:', error);
        toast.error('Failed to index website. You can add it later in Company Policies.');
      } finally {
        setIsIndexingUrl(false);
      }
    }

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500));

    onSubmit({
      companyName,
      companyDomain,
      websiteUrl,
      plan: selectedPlan,
    });

    toast.success("Link created successfully!");
    setIsLoading(false);
    onClose();
  };

  const getButtonText = () => {
    if (!selectedPlan) return "Submit";
    if (selectedPlan === "basic") return "Create Link";
    return "Pay & Create Link";
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">
            Setup Your {selectedPlan && planNames[selectedPlan]} Plan
          </DialogTitle>
          <DialogDescription>
            Enter your company details to set up your AI agent link
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="space-y-2">
            <Label htmlFor="companyName">Company Name (Optional)</Label>
            <Input
              id="companyName"
              placeholder="Acme Corporation"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="companyDomain">Company Domain (Optional)</Label>
            <Input
              id="companyDomain"
              placeholder="acme.com"
              value={companyDomain}
              onChange={(e) => setCompanyDomain(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="websiteUrl" className="flex items-center gap-2">
              <Link2 className="h-4 w-4" />
              Company Website URL (Optional)
            </Label>
            <Textarea
              id="websiteUrl"
              placeholder="https://yourcompany.com"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              rows={2}
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground">
              Your AI agents will learn from this website to answer questions about your company
            </p>
          </div>

          <div className="bg-muted p-4 rounded-lg">
            <div className="text-sm font-medium mb-1">Selected Plan</div>
            <div className="text-lg font-bold text-primary">
              {selectedPlan && planNames[selectedPlan]}
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={isLoading || isIndexingUrl}>
              {isIndexingUrl ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Indexing Website...
                </>
              ) : isLoading ? (
                "Processing..."
              ) : (
                getButtonText()
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
