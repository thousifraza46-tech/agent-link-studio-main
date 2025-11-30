import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Copy, ExternalLink, CheckCircle } from "lucide-react";
import { toast } from "sonner";

const Success = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { linkId, plan, companyName, companyDomain } = location.state || {};

  if (!linkId) {
    navigate("/");
    return null;
  }

  const getUrl = () => {
    const baseUrl = window.location.origin;
    if (plan === "basic") {
      return `${baseUrl}/kb/${linkId}`;
    }
    if (plan === "professional") {
      return `${baseUrl}/reception/${linkId}`;
    }
    return `${baseUrl}/agents/${linkId}`;
  };

  const url = getUrl();

  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    toast.success("Link copied to clipboard!");
  };

  const handleOpen = () => {
    if (plan === "basic") {
      navigate(`/kb/${linkId}`, { state: { companyName, companyDomain } });
    } else if (plan === "professional") {
      navigate(`/reception/${linkId}`, { state: { companyName, companyDomain } });
    } else {
      navigate(`/agents/${linkId}`, { state: { plan, companyName, companyDomain } });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-subtle flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full p-8 sm:p-12 text-center shadow-elegant animate-fade-in">
        <div className="w-20 h-20 rounded-full bg-gradient-primary flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="h-10 w-10 text-primary-foreground" />
        </div>

        <h1 className="text-4xl font-bold mb-4">Your Link is Ready!</h1>
        <p className="text-muted-foreground mb-8 text-lg">
          Share this link with your team to get started with your AI agents.
        </p>

        <div className="bg-muted p-4 rounded-lg mb-6 break-all">
          <code className="text-sm font-mono">{url}</code>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button onClick={handleOpen} size="lg" className="gap-2">
            <ExternalLink className="h-5 w-5" />
            Open Link
          </Button>
          <Button onClick={handleCopy} variant="outline" size="lg" className="gap-2">
            <Copy className="h-5 w-5" />
            Copy Link
          </Button>
        </div>

        <div className="mt-8 pt-8 border-t">
          <Button variant="ghost" onClick={() => navigate("/")}>
            Create Another Link
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default Success;
