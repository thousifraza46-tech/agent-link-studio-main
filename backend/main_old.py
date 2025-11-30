"""
Main FastAPI application for Policy Document Management System
"""

from fastapi import FastAPI, File, UploadFile, Form, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import List, Optional
import os
import logging
from datetime import datetime
import uuid
from dotenv import load_dotenv

from models.perception_model import PolicyPerceptionModel
from models.rag_model import RAGModel
from utils.pdf_processor import extract_text_from_pdf, get_pdf_metadata, validate_pdf
from utils.file_manager import DocumentDatabase, ensure_directory, delete_file, clean_filename
from api_orchestrator import router as orchestrator_router

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Policy Document Management API",
    description="API for managing and querying company policy documents using AI",
    version="1.0.0"
)

# CORS Configuration - Allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=False,  # Must be False when allow_origins is "*"
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
CHROMA_DB_DIR = os.getenv("CHROMA_DB_DIR", "chroma_db")
MAX_FILE_SIZE_MB = int(os.getenv("MAX_FILE_SIZE_MB", "10"))

# Ensure directories exist
ensure_directory(UPLOAD_DIR)
ensure_directory(CHROMA_DB_DIR)

# Initialize models
perception_model = PolicyPerceptionModel(
    api_key=GEMINI_API_KEY,
    model_name=os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
)
rag_model = RAGModel(api_key=GEMINI_API_KEY, db_path=CHROMA_DB_DIR)

# Initialize document database
doc_db = DocumentDatabase()

logger.info("Application initialized successfully")


@app.get("/")
async def root():
    """Root endpoint - API information"""
    return {
        "message": "Policy Document Management API",
        "version": "1.0.0",
        "status": "operational",
        "endpoints": {
            "upload": "/api/upload",
            "query": "/api/query",
            "analyze": "/api/analyze/{document_id}",
            "documents": "/api/documents",
            "delete": "/api/documents/{document_id}"
        }
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    try:
        stats = rag_model.get_collection_stats()
        return {
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "database": stats
        }
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        return JSONResponse(
            status_code=503,
            content={"status": "unhealthy", "error": str(e)}
        )


@app.post("/api/upload")
async def upload_document(
    file: UploadFile = File(...),
    company_name: str = Form(...)
):
    """
    Upload a policy document (PDF) and process it.
    
    Args:
        file: PDF file to upload
        company_name: Name of the company
        
    Returns:
        Upload confirmation with document ID and analysis
    """
    try:
        # Validate file type
        if not file.filename.lower().endswith('.pdf'):
            raise HTTPException(status_code=400, detail="Only PDF files are allowed")
        
        # Generate unique document ID
        document_id = str(uuid.uuid4())
        
        # Clean and create filename
        clean_name = clean_filename(file.filename)
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"{timestamp}_{document_id[:8]}_{clean_name}"
        file_path = os.path.join(UPLOAD_DIR, filename)
        
        # Save file
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        logger.info(f"Saved file: {file_path}")
        
        # Validate PDF
        is_valid, error_msg = validate_pdf(file_path, MAX_FILE_SIZE_MB)
        if not is_valid:
            delete_file(file_path)
            raise HTTPException(status_code=400, detail=error_msg)
        
        # Extract text from PDF
        text_content = extract_text_from_pdf(file_path)
        if not text_content:
            delete_file(file_path)
            raise HTTPException(status_code=400, detail="Could not extract text from PDF")
        
        # Get PDF metadata
        pdf_metadata = get_pdf_metadata(file_path)
        
        # Add to RAG database
        rag_metadata = {
            "document_id": document_id,
            "company_name": company_name,
            "file_name": file.filename,
            "file_path": file_path
        }
        rag_success = rag_model.add_document(document_id, text_content, rag_metadata)
        
        if not rag_success:
            logger.warning("Failed to add document to RAG database")
        
        # Analyze document using perception model
        analysis = perception_model.analyze_document(text_content, file.filename)
        
        # Save document info to database
        document_record = {
            "id": document_id,
            "company_name": company_name,
            "original_filename": file.filename,
            "stored_filename": filename,
            "file_path": file_path,
            "file_size": pdf_metadata.get("file_size", 0),
            "page_count": pdf_metadata.get("page_count", 0),
            "uploaded_at": datetime.now().isoformat(),
            "analysis_status": analysis.get("status", "pending"),
            "in_rag_db": rag_success
        }
        
        doc_db.add_document(document_record)
        
        logger.info(f"Successfully processed document {document_id}")
        
        return {
            "success": True,
            "document_id": document_id,
            "message": "Document uploaded and processed successfully",
            "document": document_record,
            "analysis": analysis.get("analysis"),
            "metadata": pdf_metadata
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error uploading document: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing document: {str(e)}")


@app.post("/api/query")
async def query_documents(
    question: str = Form(...),
    company_name: Optional[str] = Form(None),
    n_results: int = Form(3)
):
    """
    Query policy documents using natural language.
    
    Args:
        question: Natural language question
        company_name: Optional - filter by company name
        n_results: Number of relevant documents to retrieve
        
    Returns:
        Answer based on policy documents
    """
    try:
        # Search for relevant document chunks
        filter_metadata = {"company_name": company_name} if company_name else None
        search_results = rag_model.search(question, n_results=n_results, filter_metadata=filter_metadata)
        
        if not search_results:
            return {
                "answer": "I couldn't find relevant information in the policy documents to answer your question.",
                "sources": [],
                "question": question
            }
        
        # Combine context from search results
        context = "\n\n".join([
            f"Document: {result['metadata'].get('file_name', 'Unknown')}\n{result['text']}"
            for result in search_results
        ])
        
        # Get answer from perception model
        answer = perception_model.answer_question(question, context)
        
        # Format sources
        sources = [
            {
                "document": result['metadata'].get('file_name', 'Unknown'),
                "company": result['metadata'].get('company_name', 'Unknown'),
                "relevance": 1 - result.get('distance', 0)
            }
            for result in search_results
        ]
        
        return {
            "answer": answer,
            "sources": sources,
            "question": question,
            "context_used": len(search_results)
        }
        
    except Exception as e:
        logger.error(f"Error querying documents: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing query: {str(e)}")


@app.get("/api/analyze/{document_id}")
async def analyze_document(document_id: str):
    """
    Get detailed analysis of a specific document.
    
    Args:
        document_id: Document identifier
        
    Returns:
        Document analysis including key points, summary, and compliance checklist
    """
    try:
        # Get document from database
        document = doc_db.get_document(document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Extract text from PDF
        text_content = extract_text_from_pdf(document['file_path'])
        if not text_content:
            raise HTTPException(status_code=500, detail="Could not extract text from document")
        
        # Generate comprehensive analysis
        analysis = perception_model.analyze_document(text_content, document['original_filename'])
        key_points = perception_model.extract_key_points(text_content)
        compliance_checklist = perception_model.generate_compliance_checklist(text_content)
        
        return {
            "document_id": document_id,
            "document_name": document['original_filename'],
            "company_name": document['company_name'],
            "analysis": analysis.get('analysis'),
            "key_points": key_points,
            "compliance_checklist": compliance_checklist,
            "page_count": document.get('page_count', 0),
            "uploaded_at": document.get('uploaded_at')
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error analyzing document: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error analyzing document: {str(e)}")


@app.get("/api/documents")
async def list_documents(company_name: Optional[str] = Query(None)):
    """
    List all uploaded documents, optionally filtered by company.
    
    Args:
        company_name: Optional company name filter
        
    Returns:
        List of documents
    """
    try:
        if company_name:
            documents = doc_db.get_documents_by_company(company_name)
        else:
            documents = doc_db.get_all_documents()
        
        # Add summary info
        for doc in documents:
            doc['summary'] = {
                'id': doc['id'],
                'name': doc['original_filename'],
                'company': doc['company_name'],
                'size': doc.get('file_size', 0),
                'pages': doc.get('page_count', 0),
                'uploaded': doc.get('uploaded_at')
            }
        
        return {
            "total": len(documents),
            "documents": documents
        }
        
    except Exception as e:
        logger.error(f"Error listing documents: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error listing documents: {str(e)}")


@app.delete("/api/documents/{document_id}")
async def delete_document(document_id: str):
    """
    Delete a document and all associated data.
    
    Args:
        document_id: Document identifier
        
    Returns:
        Deletion confirmation
    """
    try:
        # Get document from database
        document = doc_db.get_document(document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Delete file from filesystem
        if os.path.exists(document['file_path']):
            delete_file(document['file_path'])
        
        # Delete from RAG database
        rag_model.delete_document(document_id)
        
        # Delete from document database
        doc_db.delete_document(document_id)
        
        logger.info(f"Deleted document {document_id}")
        
        return {
            "success": True,
            "message": "Document deleted successfully",
            "document_id": document_id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting document: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error deleting document: {str(e)}")


@app.post("/api/compare")
async def compare_documents(document_id1: str = Form(...), document_id2: str = Form(...)):
    """
    Compare two policy documents.
    
    Args:
        document_id1: First document ID
        document_id2: Second document ID
        
    Returns:
        Comparison analysis
    """
    try:
        # Get both documents
        doc1 = doc_db.get_document(document_id1)
        doc2 = doc_db.get_document(document_id2)
        
        if not doc1 or not doc2:
            raise HTTPException(status_code=404, detail="One or both documents not found")
        
        # Extract text from both PDFs
        text1 = extract_text_from_pdf(doc1['file_path'])
        text2 = extract_text_from_pdf(doc2['file_path'])
        
        if not text1 or not text2:
            raise HTTPException(status_code=500, detail="Could not extract text from documents")
        
        # Compare using perception model
        comparison = perception_model.compare_policies(
            text1, text2,
            doc1['original_filename'], doc2['original_filename']
        )
        
        return {
            "document1": {
                "id": document_id1,
                "name": doc1['original_filename'],
                "company": doc1['company_name']
            },
            "document2": {
                "id": document_id2,
                "name": doc2['original_filename'],
                "company": doc2['company_name']
            },
            "comparison": comparison
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error comparing documents: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error comparing documents: {str(e)}")


@app.get("/api/stats")
async def get_statistics():
    """
    Get system statistics.
    
    Returns:
        System statistics and metrics
    """
    try:
        rag_stats = rag_model.get_collection_stats()
        all_docs = doc_db.get_all_documents()
        
        # Count documents by company
        companies = {}
        for doc in all_docs:
            company = doc.get('company_name', 'Unknown')
            companies[company] = companies.get(company, 0) + 1
        
        return {
            "total_documents": len(all_docs),
            "total_companies": len(companies),
            "companies": companies,
            "rag_database": rag_stats,
            "storage_used": sum(doc.get('file_size', 0) for doc in all_docs)
        }
        
    except Exception as e:
        logger.error(f"Error getting statistics: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error getting statistics: {str(e)}")


# Include Orchestrator Router
app.include_router(orchestrator_router)


if __name__ == "__main__":
    import uvicorn
    
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    
    logger.info(f"Starting server on {host}:{port}")
    uvicorn.run(
        "main:app",
        host=host,
        port=port,
        reload=False  # Disabled to prevent restart issues
    )
