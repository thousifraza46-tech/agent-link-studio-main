import { useParams, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { AgentCard } from "@/components/AgentCard";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MessageSquare, Calendar, CheckSquare, BookOpen, UserCircle } from "lucide-react";
import { PlanType } from "@/components/PlanCard";
import TaskAgent from "./TaskAgent";
import KnowledgeAssistant from "./KnowledgeAssistant";
import ReceptionistAgent from "./ReceptionistAgent";
import MeetingScheduler from "./MeetingScheduler";

const AgentsSuite = () => {
  const { linkId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { plan, companyName, companyDomain } = location.state || {};
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);

  const agents = {
    intermediate: [
      {
        id: "knowledge",
        title: "Knowledge Agent",
        description: "Access your company's knowledge base and get instant answers to your questions.",
        icon: BookOpen,
      },
      {
        id: "task",
        title: "Task Agent",
        description: "Manage and track tasks efficiently with AI-powered assistance.",
        icon: CheckSquare,
      },
    ],
    professional: [
      {
        id: "reception",
        title: "Reception Agent",
        description: "Greet visitors, answer inquiries, and route requests automatically.",
        icon: UserCircle,
      },
      {
        id: "scheduler",
        title: "Meeting Scheduler",
        description: "Schedule meetings, manage calendars, and send reminders effortlessly.",
        icon: Calendar,
      },
      {
        id: "task",
        title: "Task Agent",
        description: "Manage and track tasks efficiently with AI-powered assistance.",
        icon: CheckSquare,
      },
      {
        id: "knowledge",
        title: "Knowledge Agent",
        description: "Access your company's knowledge base and get instant answers to your questions.",
        icon: BookOpen,
      },
    ],
  };

  const currentAgents = agents[plan as keyof typeof agents] || agents.intermediate;

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <nav className="bg-background/80 backdrop-blur-lg border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => navigate("/")} className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <div className="text-lg font-bold">AI Agents Suite</div>
          </div>
          {companyName && (
            <div className="text-sm text-muted-foreground">
              {companyName} {companyDomain && `• ${companyDomain}`}
            </div>
          )}
        </div>
      </nav>

      <div className="container mx-auto px-4 py-12">
        <div className="text-center mb-12 animate-fade-in">
          <h1 className="text-4xl font-bold mb-4">Your AI Agents Dashboard</h1>
          <p className="text-xl text-muted-foreground">
            Select an agent to start interacting with your AI assistants
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {currentAgents.map((agent, index) => (
            <div
              key={agent.id}
              className="animate-fade-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <AgentCard
                title={agent.title}
                description={agent.description}
                icon={agent.icon}
                onOpen={() => setSelectedAgent(agent.id)}
              />
            </div>
          ))}
        </div>
      </div>

      <Dialog open={!!selectedAgent} onOpenChange={() => setSelectedAgent(null)}>
        <DialogContent className={
          selectedAgent === "reception" ? "max-w-[98vw] h-[98vh] p-0 gap-0" : 
          selectedAgent === "scheduler" ? "max-w-[98vw] h-[98vh] p-0 gap-0" :
          selectedAgent === "task" ? "max-w-7xl h-[90vh]" : 
          "max-w-4xl max-h-[90vh]"
        }>
          <DialogHeader className={(selectedAgent === "reception" || selectedAgent === "scheduler") ? "sr-only" : ""}>
            <DialogTitle className="text-2xl">
              {currentAgents.find((a) => a.id === selectedAgent)?.title}
            </DialogTitle>
            <DialogDescription>
              {currentAgents.find((a) => a.id === selectedAgent)?.description}
            </DialogDescription>
          </DialogHeader>
          <div className={
            (selectedAgent === "reception" || selectedAgent === "scheduler") ? "h-full w-full overflow-auto" : 
            "mt-4 h-[calc(90vh-8rem)] overflow-hidden"
          }>
            {selectedAgent === "reception" ? (
              <ReceptionistAgent />
            ) : selectedAgent === "scheduler" ? (
              <MeetingScheduler />
            ) : selectedAgent === "task" ? (
              <TaskAgent />
            ) : (
              <KnowledgeAssistant companyName={companyName} companyDomain={companyDomain} />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AgentsSuite;
