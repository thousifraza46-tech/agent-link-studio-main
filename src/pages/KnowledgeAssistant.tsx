import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Send, Bot, User, Loader2, BookOpen, Upload, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { SourceList } from "@/components/SourceList";
import { UploadKnowledgeModal } from "@/components/UploadKnowledgeModal";

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: Array<{
    title: string;
    category: string;
    source: string;
    similarity: number;
  }>;
}

interface Topic {
  name: string;
  count: number;
}

interface KnowledgeAssistantProps {
  companyName?: string;
  companyDomain?: string;
}

const KnowledgeAssistant = ({ companyName, companyDomain }: KnowledgeAssistantProps) => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `Hello! I'm your ${companyName || "company"} Knowledge Assistant. I can help you find information from company policies, documents, and resources. What would you like to know?`,
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [topics, setTopics] = useState<Record<string, Topic>>({});
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [knowledgeBaseSize, setKnowledgeBaseSize] = useState(0);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    fetchHelpTopics();
  }, []);

  const fetchHelpTopics = async () => {
    try {
      const response = await fetch("http://localhost:8000/api/knowledge/help-topics");
      const data = await response.json();
      if (data.success) {
        setTopics(data.topics);
        setKnowledgeBaseSize(data.total_documents);
      }
    } catch (error) {
      console.error("Error fetching help topics:", error);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("http://localhost:8000/api/knowledge/query", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: userMessage.content,
          category: selectedCategory,
          top_k: 5,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response from Knowledge Assistant");
      }

      const data = await response.json();

      const assistantMessage: Message = {
        role: "assistant",
        content: data.answer || "I couldn't find relevant information to answer your question.",
        sources: data.sources,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setKnowledgeBaseSize(data.knowledge_base_size || 0);
    } catch (error) {
      console.error("Error querying knowledge base:", error);

      const errorMessage: Message = {
        role: "assistant",
        content: "I'm having trouble accessing the knowledge base right now. Please try again or contact support.",
      };
      setMessages((prev) => [...prev, errorMessage]);

      toast({
        title: "Query Failed",
        description: "Unable to query the knowledge base",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const categoryColors: Record<string, string> = {
    hr: "bg-blue-100 text-blue-800 hover:bg-blue-200",
    it: "bg-green-100 text-green-800 hover:bg-green-200",
    finance: "bg-purple-100 text-purple-800 hover:bg-purple-200",
    admin: "bg-orange-100 text-orange-800 hover:bg-orange-200",
    general: "bg-gray-100 text-gray-800 hover:bg-gray-200",
  };

  return (
    <div className="flex h-full gap-4">
      {/* Sidebar */}
      <div className="w-64 space-y-4 flex-shrink-0">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm">Categories</h3>
            <Badge variant="secondary">{knowledgeBaseSize} docs</Badge>
          </div>

          <div className="space-y-1">
            <Button
              variant={selectedCategory === null ? "default" : "ghost"}
              size="sm"
              className="w-full justify-start"
              onClick={() => setSelectedCategory(null)}
            >
              All Categories
            </Button>

            {Object.entries(topics).map(([key, topic]) => (
              <Button
                key={key}
                variant={selectedCategory === key ? "default" : "ghost"}
                size="sm"
                className="w-full justify-between"
                onClick={() => setSelectedCategory(key)}
              >
                <span>{topic.name}</span>
                <Badge variant="secondary" className="ml-auto">
                  {topic.count}
                </Badge>
              </Button>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="font-semibold text-sm mb-3">Quick Actions</h3>
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start gap-2"
            onClick={() => setIsUploadModalOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Add Knowledge
          </Button>
        </Card>

        <Card className="p-4 bg-blue-50 border-blue-200">
          <BookOpen className="h-8 w-8 text-blue-600 mb-2" />
          <h4 className="font-semibold text-sm mb-1">Knowledge Base</h4>
          <p className="text-xs text-muted-foreground">
            {knowledgeBaseSize > 0
              ? `${knowledgeBaseSize} documents indexed and ready to help you`
              : "No documents yet. Add some knowledge to get started!"}
          </p>
        </Card>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 rounded-t-xl">
          <h2 className="text-2xl font-bold">Knowledge Assistant</h2>
          {companyName && (
            <p className="text-sm opacity-90 mt-1">
              {companyName} {companyDomain && `• ${companyDomain}`}
            </p>
          )}
          {selectedCategory && (
            <Badge className="mt-2 bg-white/20 text-white border-white/30">
              Filtering: {topics[selectedCategory]?.name}
            </Badge>
          )}
        </div>

        {/* Messages */}
        <Card className="flex-1 overflow-y-auto p-6 space-y-4 rounded-none border-x">
          {messages.map((message, index) => (
            <div key={index}>
              <div
                className={`flex gap-3 ${
                  message.role === "user" ? "justify-end" : "justify-start"
                } animate-fade-in`}
              >
                {message.role === "assistant" && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-center flex-shrink-0">
                    <Bot className="h-5 w-5 text-white" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] p-4 rounded-2xl ${
                    message.role === "user"
                      ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white"
                      : "bg-muted"
                  }`}
                >
                  <div className="whitespace-pre-wrap">{message.content}</div>
                </div>
                {message.role === "user" && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-center flex-shrink-0">
                    <User className="h-5 w-5 text-white" />
                  </div>
                )}
              </div>

              {/* Show sources for assistant messages */}
              {message.role === "assistant" && message.sources && message.sources.length > 0 && (
                <div className="ml-11 mt-2">
                  <SourceList sources={message.sources} />
                </div>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </Card>

        {/* Input */}
        <div className="p-4 border rounded-b-xl bg-card">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && !isLoading && handleSend()}
              placeholder="Ask about company policies, procedures, or resources..."
              className="flex-1"
              disabled={isLoading}
            />
            <Button onClick={handleSend} className="px-6" disabled={isLoading}>
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            💡 Example: "What is our leave policy?" or "How do I reset my password?"
          </p>
        </div>
      </div>

      {/* Upload Modal */}
      <UploadKnowledgeModal
        open={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSuccess={fetchHelpTopics}
      />
    </div>
  );
};

export default KnowledgeAssistant;
