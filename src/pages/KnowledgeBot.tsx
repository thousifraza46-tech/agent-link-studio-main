import { useParams, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import KnowledgeAssistant from "./KnowledgeAssistant";

const KnowledgeBot = () => {
  const { linkId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { companyName, companyDomain } = location.state || {};

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <nav className="bg-background/80 backdrop-blur-lg border-b">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate("/")} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div className="text-lg font-bold">Knowledge Base Assistant</div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-12">
        <div className="animate-fade-in h-[80vh]">
          <KnowledgeAssistant companyName={companyName} companyDomain={companyDomain} />
        </div>
      </div>
    </div>
  );
};

export default KnowledgeBot;
