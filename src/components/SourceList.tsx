import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, FileText } from "lucide-react";

interface Source {
  title: string;
  category: string;
  source: string;
  similarity: number;
}

interface SourceListProps {
  sources: Source[];
}

export const SourceList = ({ sources }: SourceListProps) => {
  if (!sources || sources.length === 0) return null;

  const categoryColors: Record<string, string> = {
    hr: "bg-blue-100 text-blue-800",
    it: "bg-green-100 text-green-800",
    finance: "bg-purple-100 text-purple-800",
    admin: "bg-orange-100 text-orange-800",
    general: "bg-gray-100 text-gray-800",
  };

  return (
    <Card className="p-4 bg-blue-50/50 border-blue-200">
      <div className="flex items-center gap-2 mb-3">
        <FileText className="h-4 w-4 text-blue-600" />
        <h4 className="text-sm font-semibold text-blue-900">Sources Used</h4>
      </div>
      
      <div className="space-y-2">
        {sources.map((source, index) => (
          <div
            key={index}
            className="flex items-start justify-between gap-2 p-2 bg-white rounded border border-blue-100 hover:border-blue-200 transition-colors"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-blue-600">[{index + 1}]</span>
                <p className="text-sm font-medium text-gray-900 truncate">
                  {source.title}
                </p>
              </div>
              
              <div className="flex items-center gap-2">
                <Badge className={`text-xs ${categoryColors[source.category] || categoryColors.general}`}>
                  {source.category}
                </Badge>
                
                <span className="text-xs text-gray-500">
                  {Math.round(source.similarity * 100)}% match
                </span>
              </div>
            </div>
            
            {source.source.startsWith("http") && (
              <a
                href={source.source}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-shrink-0 text-blue-600 hover:text-blue-700"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
};
