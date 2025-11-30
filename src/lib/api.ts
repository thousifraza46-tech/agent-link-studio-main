/**
 * API client for connecting frontend to the Python backend
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export interface UploadResponse {
  success: boolean;
  document_id: string;
  message: string;
  document: {
    id: string;
    company_name: string;
    original_filename: string;
    file_size: number;
    page_count: number;
    uploaded_at: string;
  };
  analysis?: string;
  metadata?: {
    page_count: number;
    file_size: number;
  };
}

export interface QueryResponse {
  answer: string;
  sources: Array<{
    document: string;
    company: string;
    relevance: number;
  }>;
  question: string;
  context_used: number;
}

export interface Document {
  id: string;
  company_name: string;
  original_filename: string;
  file_size: number;
  page_count: number;
  uploaded_at: string;
}

export interface DocumentAnalysis {
  document_id: string;
  document_name: string;
  company_name: string;
  analysis: string;
  key_points: string[];
  compliance_checklist: string[];
  page_count: number;
  uploaded_at: string;
}

export const policyAPI = {
  /**
   * Upload a PDF document to the backend
   */
  async uploadDocument(file: File, companyName: string): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('company_name', companyName);

    const response = await fetch(`${API_BASE_URL}/api/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Upload failed');
    }

    return response.json();
  },

  /**
   * Query documents using natural language
   */
  async queryDocuments(
    question: string,
    companyName?: string,
    nResults: number = 3
  ): Promise<QueryResponse> {
    const formData = new FormData();
    formData.append('question', question);
    if (companyName) {
      formData.append('company_name', companyName);
    }
    formData.append('n_results', nResults.toString());

    const response = await fetch(`${API_BASE_URL}/api/query`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Query failed');
    }

    return response.json();
  },

  /**
   * Get detailed analysis of a document
   */
  async analyzeDocument(documentId: string): Promise<DocumentAnalysis> {
    const response = await fetch(`${API_BASE_URL}/api/analyze/${documentId}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Analysis failed');
    }

    return response.json();
  },

  /**
   * List all documents, optionally filtered by company
   */
  async listDocuments(companyName?: string): Promise<{ total: number; documents: Document[] }> {
    const url = new URL(`${API_BASE_URL}/api/documents`);
    if (companyName) {
      url.searchParams.append('company_name', companyName);
    }

    const response = await fetch(url.toString());

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to list documents');
    }

    return response.json();
  },

  /**
   * Delete a document
   */
  async deleteDocument(documentId: string): Promise<{ success: boolean; message: string }> {
    const response = await fetch(`${API_BASE_URL}/api/documents/${documentId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Delete failed');
    }

    return response.json();
  },

  /**
   * Compare two documents
   */
  async compareDocuments(
    documentId1: string,
    documentId2: string
  ): Promise<{
    document1: { id: string; name: string; company: string };
    document2: { id: string; name: string; company: string };
    comparison: string;
  }> {
    const formData = new FormData();
    formData.append('document_id1', documentId1);
    formData.append('document_id2', documentId2);

    const response = await fetch(`${API_BASE_URL}/api/compare`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Comparison failed');
    }

    return response.json();
  },

  /**
   * Get system statistics
   */
  async getStatistics(): Promise<{
    total_documents: number;
    total_companies: number;
    companies: Record<string, number>;
    rag_database: {
      total_chunks: number;
      total_documents: number;
    };
    storage_used: number;
  }> {
    const response = await fetch(`${API_BASE_URL}/api/stats`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to get statistics');
    }

    return response.json();
  },

  /**
   * Check backend health
   */
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    const response = await fetch(`${API_BASE_URL}/health`);

    if (!response.ok) {
      throw new Error('Backend is not healthy');
    }

    return response.json();
  },
};
