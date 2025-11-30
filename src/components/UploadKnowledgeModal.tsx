import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link, FileText, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface UploadKnowledgeModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const UploadKnowledgeModal = ({ open, onClose, onSuccess }: UploadKnowledgeModalProps) => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("url");
  const [isLoading, setIsLoading] = useState(false);

  // URL Form
  const [url, setUrl] = useState("");
  const [urlCategory, setUrlCategory] = useState("general");

  // Document Form
  const [docTitle, setDocTitle] = useState("");
  const [docContent, setDocContent] = useState("");
  const [docCategory, setDocCategory] = useState("general");

  const handleIndexUrl = async () => {
    if (!url.trim()) {
      toast({
        title: "Error",
        description: "Please enter a URL",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("http://localhost:8000/api/knowledge/index-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          category: urlCategory,
          max_pages: 10,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: `Indexed ${data.chunks_indexed} knowledge chunks from URL`,
        });
        setUrl("");
        setUrlCategory("general");
        onSuccess();
        onClose();
      } else {
        throw new Error(data.message || "Failed to index URL");
      }
    } catch (error) {
      console.error("Error indexing URL:", error);
      toast({
        title: "Error",
        description: "Failed to index URL. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleIndexDocument = async () => {
    if (!docTitle.trim() || !docContent.trim()) {
      toast({
        title: "Error",
        description: "Please provide both title and content",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("http://localhost:8000/api/knowledge/index-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: docTitle.trim(),
          content: docContent.trim(),
          category: docCategory,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: `Indexed ${data.chunks_indexed} knowledge chunks from document`,
        });
        setDocTitle("");
        setDocContent("");
        setDocCategory("general");
        onSuccess();
        onClose();
      } else {
        throw new Error(data.message || "Failed to index document");
      }
    } catch (error) {
      console.error("Error indexing document:", error);
      toast({
        title: "Error",
        description: "Failed to index document. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Knowledge to Database</DialogTitle>
          <DialogDescription>
            Index website URLs or upload document content to enhance the AI assistant's knowledge base
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="url">
              <Link className="h-4 w-4 mr-2" />
              Index URL
            </TabsTrigger>
            <TabsTrigger value="document">
              <FileText className="h-4 w-4 mr-2" />
              Add Document
            </TabsTrigger>
          </TabsList>

          <TabsContent value="url" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="url">Website URL</Label>
              <Input
                id="url"
                type="url"
                placeholder="https://example.com/policy-page"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                disabled={isLoading}
              />
              <p className="text-sm text-muted-foreground">
                The system will crawl up to 10 pages from this URL
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="url-category">Category</Label>
              <Select value={urlCategory} onValueChange={setUrlCategory} disabled={isLoading}>
                <SelectTrigger id="url-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hr">HR Policy</SelectItem>
                  <SelectItem value="it">IT Support</SelectItem>
                  <SelectItem value="finance">Finance</SelectItem>
                  <SelectItem value="admin">Administration</SelectItem>
                  <SelectItem value="general">General</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button onClick={handleIndexUrl} disabled={isLoading} className="w-full">
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Indexing...
                </>
              ) : (
                "Index URL"
              )}
            </Button>
          </TabsContent>

          <TabsContent value="document" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="doc-title">Document Title</Label>
              <Input
                id="doc-title"
                placeholder="e.g., Leave Policy 2025"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="doc-content">Document Content</Label>
              <Textarea
                id="doc-content"
                placeholder="Paste your document content here..."
                rows={10}
                value={docContent}
                onChange={(e) => setDocContent(e.target.value)}
                disabled={isLoading}
              />
              <p className="text-sm text-muted-foreground">
                Paste policy text, FAQ content, or any knowledge document
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="doc-category">Category</Label>
              <Select value={docCategory} onValueChange={setDocCategory} disabled={isLoading}>
                <SelectTrigger id="doc-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hr">HR Policy</SelectItem>
                  <SelectItem value="it">IT Support</SelectItem>
                  <SelectItem value="finance">Finance</SelectItem>
                  <SelectItem value="admin">Administration</SelectItem>
                  <SelectItem value="general">General</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button onClick={handleIndexDocument} disabled={isLoading} className="w-full">
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Indexing...
                </>
              ) : (
                "Index Document"
              )}
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
