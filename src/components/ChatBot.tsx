import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Send, Bot, User, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ChatBotProps {
  companyName?: string;
  companyDomain?: string;
}

export const ChatBot = ({ companyName, companyDomain }: ChatBotProps) => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `Hello! I'm your ${companyName || "company"} knowledge assistant. I can answer questions based on your indexed company website. How can I help you today?`,
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const cleanQuery = input.trim();
    const userMessage: Message = { role: "user", content: cleanQuery };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      // Call the backend API to query indexed websites
      const response = await fetch('http://localhost:8000/api/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: cleanQuery,
          mode: 'web_search'
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from AI');
      }

      const data = await response.json();
      
      console.log("API Response:", data);
      
      // Extract AI response from simplified API
      let assistantContent = "I couldn't find relevant information to answer your question.";
      
      if (data.ai_answer) {
        assistantContent = data.ai_answer;
      } else if (data.error) {
        assistantContent = `Error: ${data.error}`;
      }

      const assistantMessage: Message = {
        role: "assistant",
        content: assistantContent,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Error querying knowledge base:", error);
      
      const errorMessage: Message = {
        role: "assistant",
        content: "I'm having trouble accessing the knowledge base right now. Please make sure you have created a plan and indexed your company website first.",
      };
      setMessages((prev) => [...prev, errorMessage]);
      
      toast({
        title: "Query Failed",
        description: "Unable to query the knowledge base. Please create a plan and index your website first.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[600px]">
      {/* Header */}
      <div className="bg-gradient-primary text-primary-foreground p-6 rounded-t-xl">
        <h2 className="text-2xl font-bold">Knowledge Base Assistant</h2>
        {companyName && (
          <p className="text-sm opacity-90 mt-1">
            {companyName} {companyDomain && `• ${companyDomain}`}
          </p>
        )}
      </div>

      {/* Messages */}
      <Card className="flex-1 overflow-y-auto p-6 space-y-4 rounded-none border-x">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex gap-3 ${
              message.role === "user" ? "justify-end" : "justify-start"
            } animate-fade-in`}
          >
            {message.role === "assistant" && (
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Bot className="h-5 w-5 text-primary" />
              </div>
            )}
            <div
              className={`max-w-[80%] p-4 rounded-2xl ${
                message.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted"
              }`}
            >
              {message.content}
            </div>
            {message.role === "user" && (
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                <User className="h-5 w-5 text-primary-foreground" />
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
            placeholder="Ask a question about your company..."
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
      </div>
    </div>
  );
};
