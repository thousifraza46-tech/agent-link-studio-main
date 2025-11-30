import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LucideIcon } from "lucide-react";

interface AgentCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  onOpen: () => void;
}

export const AgentCard = ({ title, description, icon: Icon, onOpen }: AgentCardProps) => {
  return (
    <Card className="p-6 hover:shadow-elegant transition-all group cursor-pointer">
      <div className="flex flex-col h-full">
        <div className="w-14 h-14 rounded-xl bg-gradient-primary flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
          <Icon className="h-7 w-7 text-primary-foreground" />
        </div>
        
        <h3 className="text-xl font-bold mb-2">{title}</h3>
        <p className="text-muted-foreground mb-6 flex-1">{description}</p>
        
        <Button onClick={onOpen} variant="outline" className="w-full">
          Open Agent
        </Button>
      </div>
    </Card>
  );
};
