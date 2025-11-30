import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Bot, User, Loader2, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { TaskCard, Task } from "@/components/TaskCard";
import { TaskSidebar } from "@/components/TaskSidebar";

interface Message {
  role: "user" | "assistant";
  content: string;
  tasks?: Task[];
}

const TaskAgent = () => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hello! I'm your AI Task Agent. I can help you create, manage, and organize your tasks. What would you like to do today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load tasks on mount
  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await fetch("http://localhost:8000/api/tasks");
      const data = await response.json();
      if (data.success) {
        setTasks(data.tasks);
      }
    } catch (error) {
      console.error("Error fetching tasks:", error);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      // Send message to Task Agent API
      const response = await fetch("http://localhost:8000/api/task-agent/message", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage.content,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response from Task Agent");
      }

      const data = await response.json();

      // Process action_data to perform task operations
      const actionData = data.action_data;
      const createdTasks: Task[] = [];

      if (actionData) {
        switch (actionData.action) {
          case "create_task":
            if (actionData.task) {
              const createResponse = await fetch("http://localhost:8000/api/tasks/create", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(actionData.task),
              });
              const createData = await createResponse.json();
              if (createData.success) {
                createdTasks.push(createData.task);
                await fetchTasks(); // Refresh task list
              }
            }
            break;

          case "update_task":
          case "complete_task":
            if (actionData.task_id) {
              const updatePayload = actionData.task_id
                ? { task_id: actionData.task_id, ...actionData.updates }
                : actionData;
                
              await fetch("http://localhost:8000/api/tasks/update", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updatePayload),
              });
              await fetchTasks(); // Refresh task list
            }
            break;

          case "delete_task":
            if (actionData.task_id) {
              await fetch("http://localhost:8000/api/tasks/delete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ task_id: actionData.task_id }),
              });
              await fetchTasks(); // Refresh task list
            }
            break;
        }
      }

      // Add assistant message
      const assistantMessage: Message = {
        role: "assistant",
        content: actionData?.message || data.ai_response || "I've processed your request!",
        tasks: createdTasks.length > 0 ? createdTasks : undefined,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Error:", error);

      const errorMessage: Message = {
        role: "assistant",
        content: "I'm having trouble processing your request. Please try again.",
      };
      setMessages((prev) => [...prev, errorMessage]);

      toast({
        title: "Error",
        description: "Failed to process your request",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    try {
      await fetch("http://localhost:8000/api/tasks/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task_id: taskId,
          status: tasks.find(t => t.task_id === taskId)?.status === "completed" ? "pending" : "completed",
        }),
      });
      await fetchTasks();
      
      toast({
        title: "Task Updated",
        description: "Task status has been updated",
      });
    } catch (error) {
      console.error("Error updating task:", error);
      toast({
        title: "Error",
        description: "Failed to update task",
        variant: "destructive",
      });
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await fetch("http://localhost:8000/api/tasks/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task_id: taskId }),
      });
      await fetchTasks();
      
      toast({
        title: "Task Deleted",
        description: "Task has been removed",
      });
    } catch (error) {
      console.error("Error deleting task:", error);
      toast({
        title: "Error",
        description: "Failed to delete task",
        variant: "destructive",
      });
    }
  };

  const handleEditTask = async (task: Task) => {
    setInput(`Edit task: ${task.title}`);
  };

  // Filter tasks
  const filteredTasks = tasks.filter((task) => {
    if (selectedStatus && task.status !== selectedStatus) return false;
    if (selectedCategory && task.category !== selectedCategory) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Sparkles className="h-8 w-8 text-purple-600" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
              Task Agent
            </h1>
          </div>
          <p className="text-gray-600">Your AI-powered task management assistant</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <TaskSidebar
              tasks={tasks}
              selectedCategory={selectedCategory}
              selectedStatus={selectedStatus}
              onCategoryChange={setSelectedCategory}
              onStatusChange={setSelectedStatus}
            />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Chat Interface */}
            <Card className="p-6">
              <div className="flex flex-col h-[500px]">
                {/* Messages */}
                <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                  {messages.map((message, index) => (
                    <div key={index}>
                      <div
                        className={`flex gap-3 ${
                          message.role === "user" ? "justify-end" : "justify-start"
                        } animate-fade-in`}
                      >
                        {message.role === "assistant" && (
                          <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                            <Bot className="h-5 w-5 text-purple-600" />
                          </div>
                        )}
                        <div
                          className={`max-w-[80%] p-4 rounded-2xl ${
                            message.role === "user"
                              ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white"
                              : "bg-gray-100 text-gray-900"
                          }`}
                        >
                          {message.content}
                        </div>
                        {message.role === "user" && (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center flex-shrink-0">
                            <User className="h-5 w-5 text-white" />
                          </div>
                        )}
                      </div>

                      {/* Show created tasks inline */}
                      {message.tasks && message.tasks.length > 0 && (
                        <div className="ml-11 mt-2 space-y-2">
                          {message.tasks.map((task) => (
                            <TaskCard
                              key={task.task_id}
                              task={task}
                              onComplete={handleCompleteTask}
                              onDelete={handleDeleteTask}
                              onEdit={handleEditTask}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="flex gap-2">
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && !isLoading && handleSend()}
                    placeholder="Describe your task or ask anything..."
                    className="flex-1"
                    disabled={isLoading}
                  />
                  <Button onClick={handleSend} disabled={isLoading} size="lg">
                    {isLoading ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Send className="h-5 w-5" />
                    )}
                  </Button>
                </div>
              </div>
            </Card>

            {/* Tasks List */}
            <div>
              <h2 className="text-2xl font-bold mb-4">
                Your Tasks ({filteredTasks.length})
              </h2>
              {filteredTasks.length === 0 ? (
                <Card className="p-8 text-center text-gray-500">
                  <p>No tasks found. Create one by chatting with the AI agent above!</p>
                </Card>
              ) : (
                <div className="space-y-3">
                  {filteredTasks.map((task) => (
                    <TaskCard
                      key={task.task_id}
                      task={task}
                      onComplete={handleCompleteTask}
                      onDelete={handleDeleteTask}
                      onEdit={handleEditTask}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskAgent;
