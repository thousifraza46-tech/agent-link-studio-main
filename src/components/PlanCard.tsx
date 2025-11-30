import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Check } from "lucide-react";

export type PlanType = "basic" | "intermediate" | "professional";

interface PlanCardProps {
  plan: PlanType;
  price: string;
  features: string[];
  buttonText: string;
  onSelect: (plan: PlanType) => void;
  featured?: boolean;
}

export const PlanCard = ({
  plan,
  price,
  features,
  buttonText,
  onSelect,
  featured = false,
}: PlanCardProps) => {
  const planNames = {
    basic: "Basic",
    intermediate: "Intermediate",
    professional: "Professional",
  };

  return (
    <Card
      className={`relative p-8 transition-all hover:shadow-elegant ${
        featured ? "border-primary shadow-elegant scale-105" : "hover:scale-105"
      }`}
    >
      {featured && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2">
          <span className="px-4 py-1 rounded-full bg-gradient-primary text-primary-foreground text-sm font-medium shadow-lg">
            Most Popular
          </span>
        </div>
      )}

      <div className="text-center space-y-6">
        <div>
          <h3 className="text-2xl font-bold mb-2">{planNames[plan]}</h3>
          <div className="text-4xl font-bold text-primary">{price}</div>
          {plan !== "basic" && (
            <div className="text-sm text-muted-foreground mt-1">One-time payment</div>
          )}
        </div>

        <div className="space-y-3 py-6">
          {features.map((feature, index) => (
            <div key={index} className="flex items-start gap-3">
              <div className="mt-1 rounded-full bg-primary/10 p-1">
                <Check className="h-4 w-4 text-primary" />
              </div>
              <span className="text-left text-card-foreground">{feature}</span>
            </div>
          ))}
        </div>

        <Button
          className="w-full text-lg"
          variant={featured ? "default" : "outline"}
          onClick={() => onSelect(plan)}
        >
          {buttonText}
        </Button>
      </div>
    </Card>
  );
};
