import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Circle, Trash2, Edit, Calendar, AlertCircle } from "lucide-react";
import { useState } from "react";

export interface Task {
  task_id: string;
  title: string;
  description: string;
  created_at: string;
  due_date: string | null;
  priority: "low" | "medium" | "high";
  status: "pending" | "completed";
  category: "work" | "personal" | "study";
  ai_notes?: string;
}

interface TaskCardProps {
  task: Task;
  onComplete: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onEdit: (task: Task) => void;
}

export const TaskCard = ({ task, onComplete, onDelete, onEdit }: TaskCardProps) => {
  const [isHovered, setIsHovered] = useState(false);

  const priorityColors = {
    low: "bg-green-100 text-green-800 border-green-200",
    medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
    high: "bg-red-100 text-red-800 border-red-200",
  };

  const categoryColors = {
    work: "bg-blue-100 text-blue-800",
    personal: "bg-purple-100 text-purple-800",
    study: "bg-orange-100 text-orange-800",
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== "completed";

  return (
    <Card
      className={`p-4 transition-all duration-200 ${
        task.status === "completed" ? "opacity-60" : ""
      } ${isHovered ? "shadow-lg scale-[1.02]" : "shadow"}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-start gap-3">
        {/* Status Icon */}
        <button
          onClick={() => onComplete(task.task_id)}
          className="mt-1 transition-colors"
        >
          {task.status === "completed" ? (
            <CheckCircle2 className="h-5 w-5 text-green-600" />
          ) : (
            <Circle className="h-5 w-5 text-gray-400 hover:text-primary" />
          )}
        </button>

        {/* Task Content */}
        <div className="flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3
              className={`font-semibold text-lg ${
                task.status === "completed" ? "line-through text-gray-500" : ""
              }`}
            >
              {task.title}
            </h3>
            
            {/* Action Buttons */}
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(task)}
                className="h-8 w-8 p-0"
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(task.task_id)}
                className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Description */}
          {task.description && (
            <p className="text-sm text-gray-600 mt-1">{task.description}</p>
          )}

          {/* Badges and Metadata */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            {/* Priority Badge */}
            <Badge className={`${priorityColors[task.priority]} border`}>
              {task.priority}
            </Badge>

            {/* Category Badge */}
            <Badge className={categoryColors[task.category]}>
              {task.category}
            </Badge>

            {/* Due Date */}
            {task.due_date && (
              <div
                className={`flex items-center gap-1 text-xs ${
                  isOverdue ? "text-red-600 font-medium" : "text-gray-600"
                }`}
              >
                {isOverdue ? (
                  <AlertCircle className="h-3.5 w-3.5" />
                ) : (
                  <Calendar className="h-3.5 w-3.5" />
                )}
                <span>{formatDate(task.due_date)}</span>
                {isOverdue && <span className="font-semibold">(Overdue)</span>}
              </div>
            )}
          </div>

          {/* AI Notes */}
          {task.ai_notes && (
            <div className="mt-2 p-2 bg-blue-50 rounded text-xs text-blue-900 border border-blue-200">
              <span className="font-medium">AI Suggestion:</span> {task.ai_notes}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};
