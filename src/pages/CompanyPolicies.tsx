import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Upload, FileText, Trash2, Download, ArrowLeft, Globe, Link2, CheckCircle2, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface UploadedDocument {
  id: string;
  name: string;
  size: number;
  uploadedAt: Date;
  url: string;
}

const CompanyPolicies = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [isIndexingUrl, setIsIndexingUrl] = useState(false);
  const [indexedUrls, setIndexedUrls] = useState<string[]>([]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    if (!companyName.trim()) {
      toast({
        title: "Company Name Required",
        description: "Please enter your company name before uploading documents.",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        // Validate file type
        if (file.type !== "application/pdf") {
          toast({
            title: "Invalid File Type",
            description: `${file.name} is not a PDF file. Only PDF files are allowed.`,
            variant: "destructive",
          });
          continue;
        }

        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
          toast({
            title: "File Too Large",
            description: `${file.name} exceeds 10MB limit.`,
            variant: "destructive",
          });
          continue;
        }

        // Create a sanitized filename
        const timestamp = Date.now();
        const sanitizedCompanyName = companyName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        const sanitizedFileName = file.name.replace(/[^a-z0-9.]/gi, '_').toLowerCase();
        const storagePath = `company-policies/${sanitizedCompanyName}/${timestamp}_${sanitizedFileName}`;

        // Upload to Supabase Storage
        const { data, error } = await supabase.storage
          .from("documents")
          .upload(storagePath, file);

        if (error) {
          console.error("Upload error:", error);
          toast({
            title: "Upload Failed",
            description: `Failed to upload ${file.name}. Please try again.`,
            variant: "destructive",
          });
          continue;
        }

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from("documents")
          .getPublicUrl(storagePath);

        // Add to documents list
        const newDocument: UploadedDocument = {
          id: data.path,
          name: file.name,
          size: file.size,
          uploadedAt: new Date(),
          url: publicUrl,
        };

        setDocuments(prev => [...prev, newDocument]);

        toast({
          title: "Upload Successful",
          description: `${file.name} has been uploaded successfully.`,
        });
      }
    } catch (error) {
      console.error("Error during upload:", error);
      toast({
        title: "Upload Error",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      // Reset file input
      event.target.value = "";
    }
  };

  const handleDelete = async (documentId: string) => {
    try {
      const { error } = await supabase.storage
        .from("documents")
        .remove([documentId]);

      if (error) {
        toast({
          title: "Delete Failed",
          description: "Failed to delete the document. Please try again.",
          variant: "destructive",
        });
        return;
      }

      setDocuments(prev => prev.filter(doc => doc.id !== documentId));
      toast({
        title: "Document Deleted",
        description: "The document has been removed successfully.",
      });
    } catch (error) {
      console.error("Error deleting document:", error);
      toast({
        title: "Delete Error",
        description: "An unexpected error occurred.",
        variant: "destructive",
      });
    }
  };

  const validateUrl = (url: string): boolean => {
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const handleIndexWebsite = async () => {
    if (!websiteUrl.trim()) {
      toast({
        title: "URL Required",
        description: "Please enter a website URL.",
        variant: "destructive",
      });
      return;
    }

    if (!validateUrl(websiteUrl)) {
      toast({
        title: "Invalid URL",
        description: "Please enter a valid website URL (e.g., https://example.com)",
        variant: "destructive",
      });
      return;
    }

    if (!companyName.trim()) {
      toast({
        title: "Company Name Required",
        description: "Please enter your company name before indexing a website.",
        variant: "destructive",
      });
      return;
    }

    setIsIndexingUrl(true);

    try {
      // Call the backend API to index the website
      const response = await fetch('http://localhost:8000/api/orchestrator/policy/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: websiteUrl,
          max_pages: 10,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Failed to index website');
      }

      const data = await response.json();

      setIndexedUrls(prev => [...prev, websiteUrl]);
      setWebsiteUrl("");

      toast({
        title: "✅ Website Indexed Successfully",
        description: `Indexed ${data.pages_indexed || 0} pages. Your chatbot can now answer questions about this website.`,
      });
    } catch (error) {
      console.error("Error indexing website:", error);
      
      let errorMessage = "Failed to index the website.";
      
      if (error instanceof TypeError && error.message === "Failed to fetch") {
        errorMessage = "Cannot connect to backend server. Make sure it's running on http://localhost:8000";
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Indexing Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsIndexingUrl(false);
    }
  };

  const handleRemoveUrl = (urlToRemove: string) => {
    setIndexedUrls(prev => prev.filter(url => url !== urlToRemove));
    toast({
      title: "URL Removed",
      description: "The website has been removed from the knowledge base.",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-background/80 backdrop-blur-lg border-b z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            AI Agents
          </div>
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Button>
        </div>
      </nav>

      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">
              Company Policies & Rules
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Upload your company's rules, policies, and documentation in PDF format. 
              Keep everything organized and accessible in one place.
            </p>
          </div>

          {/* Company Name Input */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Company Information</CardTitle>
              <CardDescription>
                Enter your company name to organize your documents
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name</Label>
                <Input
                  id="companyName"
                  placeholder="Enter your company name"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Upload Section */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Upload Documents (Optional)</CardTitle>
              <CardDescription>
                Upload PDF files containing your company policies, rules, and procedures (Max 10MB per file)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-dashed border-primary/20 rounded-lg p-8 text-center hover:border-primary/40 transition-colors">
                <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <Label htmlFor="file-upload" className="cursor-pointer">
                  <div className="text-lg font-medium mb-2">
                    Click to upload or drag and drop
                  </div>
                  <div className="text-sm text-muted-foreground mb-4">
                    PDF files only (up to 10MB)
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isUploading || !companyName.trim()}
                    asChild
                  >
                    <span>
                      {isUploading ? "Uploading..." : "Select Files"}
                    </span>
                  </Button>
                </Label>
                <Input
                  id="file-upload"
                  type="file"
                  accept=".pdf"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={isUploading || !companyName.trim()}
                />
              </div>
            </CardContent>
          </Card>

          {/* Documents List */}
          {documents.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Uploaded Documents</CardTitle>
                <CardDescription>
                  Manage your uploaded policy documents
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <FileText className="h-8 w-8 text-primary" />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium truncate">{doc.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {formatFileSize(doc.size)} • Uploaded on {doc.uploadedAt.toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => window.open(doc.url, "_blank")}
                          title="Download"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDelete(doc.id)}
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Empty State */}
          {documents.length === 0 && companyName && (
            <Card className="border-dashed">
              <CardContent className="pt-12 pb-12 text-center">
                <FileText className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="text-lg font-medium mb-2">No documents uploaded yet</h3>
                <p className="text-muted-foreground">
                  Upload your first policy document to get started
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompanyPolicies;
