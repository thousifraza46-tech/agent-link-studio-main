import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Briefcase, 
  User, 
  GraduationCap, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  ListFilter
} from "lucide-react";
import { Task } from "./TaskCard";

interface TaskSidebarProps {
  tasks: Task[];
  selectedCategory: string | null;
  selectedStatus: string | null;
  onCategoryChange: (category: string | null) => void;
  onStatusChange: (status: string | null) => void;
}

export const TaskSidebar = ({
  tasks,
  selectedCategory,
  selectedStatus,
  onCategoryChange,
  onStatusChange,
}: TaskSidebarProps) => {
  
  // Calculate stats
  const pendingCount = tasks.filter(t => t.status === "pending").length;
  const completedCount = tasks.filter(t => t.status === "completed").length;
  
  const dueTodayCount = tasks.filter(t => {
    if (!t.due_date || t.status === "completed") return false;
    const today = new Date().toDateString();
    const dueDate = new Date(t.due_date).toDateString();
    return today === dueDate;
  }).length;
  
  const overdueCount = tasks.filter(t => {
    if (!t.due_date || t.status === "completed") return false;
    return new Date(t.due_date) < new Date();
  }).length;

  const categories = [
    { id: "work", label: "Work", icon: Briefcase, color: "text-blue-600" },
    { id: "personal", label: "Personal", icon: User, color: "text-purple-600" },
    { id: "study", label: "Study", icon: GraduationCap, color: "text-orange-600" },
  ];

  const statuses = [
    { id: "all", label: "All Tasks", icon: ListFilter },
    { id: "pending", label: "Pending", icon: Clock },
    { id: "completed", label: "Completed", icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-4">
      {/* Stats Card */}
      <Card className="p-4">
        <h3 className="font-semibold text-sm text-gray-600 mb-3">Task Statistics</h3>
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm">Pending</span>
            <Badge variant="secondary">{pendingCount}</Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm">Completed</span>
            <Badge variant="secondary">{completedCount}</Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm">Due Today</span>
            <Badge className="bg-yellow-100 text-yellow-800">{dueTodayCount}</Badge>
          </div>
          {overdueCount > 0 && (
            <div className="flex justify-between items-center">
              <span className="text-sm flex items-center gap-1">
                <AlertCircle className="h-3 w-3 text-red-600" />
                Overdue
              </span>
              <Badge className="bg-red-100 text-red-800">{overdueCount}</Badge>
            </div>
          )}
        </div>
      </Card>

      {/* Filter by Status */}
      <Card className="p-4">
        <h3 className="font-semibold text-sm text-gray-600 mb-3">Filter by Status</h3>
        <div className="space-y-1">
          {statuses.map((status) => {
            const Icon = status.icon;
            const isSelected = 
              (status.id === "all" && !selectedStatus) || 
              selectedStatus === status.id;
            
            return (
              <Button
                key={status.id}
                variant={isSelected ? "default" : "ghost"}
                size="sm"
                className="w-full justify-start"
                onClick={() => onStatusChange(status.id === "all" ? null : status.id)}
              >
                <Icon className="h-4 w-4 mr-2" />
                {status.label}
              </Button>
            );
          })}
        </div>
      </Card>

      {/* Filter by Category */}
      <Card className="p-4">
        <h3 className="font-semibold text-sm text-gray-600 mb-3">Categories</h3>
        <div className="space-y-1">
          <Button
            variant={!selectedCategory ? "default" : "ghost"}
            size="sm"
            className="w-full justify-start"
            onClick={() => onCategoryChange(null)}
          >
            <ListFilter className="h-4 w-4 mr-2" />
            All Categories
          </Button>
          
          {categories.map((category) => {
            const Icon = category.icon;
            const count = tasks.filter(t => t.category === category.id).length;
            const isSelected = selectedCategory === category.id;
            
            return (
              <Button
                key={category.id}
                variant={isSelected ? "default" : "ghost"}
                size="sm"
                className="w-full justify-between"
                onClick={() => onCategoryChange(category.id)}
              >
                <div className="flex items-center">
                  <Icon className={`h-4 w-4 mr-2 ${category.color}`} />
                  {category.label}
                </div>
                <Badge variant="secondary" className="ml-auto">
                  {count}
                </Badge>
              </Button>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
