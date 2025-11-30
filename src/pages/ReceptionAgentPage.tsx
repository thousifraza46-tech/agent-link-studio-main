import { useParams, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Home } from "lucide-react";
import ReceptionistAgent from "./ReceptionistAgent";

const ReceptionAgentPage = () => {
  const { linkId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { companyName, companyDomain } = location.state || {};

  return (
    <div className="min-h-screen bg-gradient-subtle flex flex-col">
      {/* Navigation */}
      <nav className="bg-background/80 backdrop-blur-lg border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              onClick={() => navigate(`/agents/${linkId}`, { state: { plan: "professional", companyName, companyDomain } })} 
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Suite
            </Button>
            <div className="text-lg font-bold">Receptionist AI Voice Agent</div>
          </div>
          {companyName && (
            <div className="text-sm text-muted-foreground">
              {companyName} {companyDomain && `• ${companyDomain}`}
            </div>
          )}
        </div>
      </nav>

      {/* Main Content */}
      <div className="h-[calc(100vh-73px)] overflow-hidden">
        <ReceptionistAgent />
      </div>
    </div>
  );
};

export default ReceptionAgentPage;
