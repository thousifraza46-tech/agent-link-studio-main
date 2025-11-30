# Policy Document Management Backend

A powerful Python backend built with FastAPI that uses Google Gemini AI to process, analyze, and query company policy documents.

## 🚀 Features

### Core Capabilities
- **PDF Upload & Processing**: Upload company policy documents in PDF format
- **AI-Powered Analysis**: Automatic document analysis using Gemini AI
- **RAG (Retrieval Augmented Generation)**: Intelligent document search and question answering
- **Perception Model**: Advanced understanding of policy content and context
- **Vector Database**: ChromaDB for efficient similarity search
- **Document Comparison**: Compare multiple policy documents
- **Compliance Tracking**: Generate compliance checklists from policies

### API Endpoints
- `POST /api/upload` - Upload and process PDF documents
- `POST /api/query` - Query documents using natural language
- `GET /api/analyze/{document_id}` - Get detailed document analysis
- `GET /api/documents` - List all documents (with optional filtering)
- `DELETE /api/documents/{document_id}` - Delete documents
- `POST /api/compare` - Compare two documents
- `GET /api/stats` - Get system statistics
- `GET /health` - Health check endpoint

## 📋 Prerequisites

- Python 3.8 or higher
- Google Gemini API key
- 500MB+ free disk space (for ChromaDB)

## 🔧 Installation

### 1. Navigate to Backend Directory
```bash
cd backend
```

### 2. Create Virtual Environment
```bash
# Windows
python -m venv venv
.\venv\Scripts\activate

# Linux/Mac
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure Environment
The `.env` file is already configured with your Gemini API key:
```env
GEMINI_API_KEY=AIzaSyDJUn3e8F9l-VMhFGXFoGwtTDyzhamKpJE
```

You can modify other settings if needed:
- `HOST` - Server host (default: 0.0.0.0)
- `PORT` - Server port (default: 8000)
- `MAX_FILE_SIZE_MB` - Maximum PDF file size (default: 10)
- `ALLOWED_ORIGINS` - CORS allowed origins

## 🚀 Running the Server

### Development Mode
```bash
python main.py
```

or

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Production Mode
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4
```

The server will start at: `http://localhost:8000`

API Documentation (Swagger): `http://localhost:8000/docs`

## 📁 Project Structure

```
backend/
├── main.py                      # FastAPI application entry point
├── .env                         # Environment variables (includes API key)
├── requirements.txt             # Python dependencies
├── documents_db.json           # Document metadata database
│
├── models/                     # AI Models
│   ├── __init__.py
│   ├── perception_model.py    # Gemini-based perception model
│   └── rag_model.py           # RAG implementation with ChromaDB
│
├── utils/                      # Utility modules
│   ├── __init__.py
│   ├── pdf_processor.py       # PDF extraction and validation
│   └── file_manager.py        # File and database management
│
├── uploads/                    # Uploaded PDF files storage
├── chroma_db/                  # ChromaDB vector database
└── tests/                      # Unit tests
```

## 🔍 Usage Examples

### 1. Upload a Document
```bash
curl -X POST "http://localhost:8000/api/upload" \
  -F "file=@employee_handbook.pdf" \
  -F "company_name=Acme Corp"
```

Response:
```json
{
  "success": true,
  "document_id": "abc123...",
  "message": "Document uploaded and processed successfully",
  "analysis": "...",
  "metadata": {...}
}
```

### 2. Query Documents
```bash
curl -X POST "http://localhost:8000/api/query" \
  -F "question=What is the remote work policy?" \
  -F "company_name=Acme Corp"
```

Response:
```json
{
  "answer": "Based on the policy documents...",
  "sources": [...],
  "question": "What is the remote work policy?"
}
```

### 3. Analyze a Document
```bash
curl "http://localhost:8000/api/analyze/abc123..."
```

### 4. List All Documents
```bash
curl "http://localhost:8000/api/documents"
```

### 5. Delete a Document
```bash
curl -X DELETE "http://localhost:8000/api/documents/abc123..."
```

## 🧠 Perception Model Features

The Perception Model provides advanced AI capabilities:

### Document Analysis
- **Comprehensive Summary**: Generates 2-3 sentence summaries
- **Key Policy Extraction**: Identifies main policies with descriptions
- **Rule Identification**: Lists critical rules employees must follow
- **Target Audience**: Determines who the document applies to
- **Compliance Requirements**: Identifies legal/regulatory requirements
- **Action Items**: Extracts required employee actions
- **Risk Assessment**: Highlights areas of concern

### Question Answering
- Natural language understanding
- Context-aware responses
- Citation of sources
- Conversation continuity

### Additional Capabilities
- **Key Points Extraction**: Distills documents into key points
- **Policy Comparison**: Identifies differences between documents
- **Role-Based Summaries**: Customizes summaries for specific roles
- **Gap Detection**: Identifies missing policy coverage
- **Compliance Checklists**: Generates actionable checklists

## 🔄 RAG (Retrieval Augmented Generation)

The RAG model enables intelligent document retrieval:

- **Vector Embeddings**: Uses Gemini's embedding model
- **Semantic Search**: Finds relevant content by meaning, not just keywords
- **Document Chunking**: Splits large documents for better retrieval
- **ChromaDB Integration**: Fast vector similarity search
- **Persistent Storage**: Documents remain available across restarts

## 🛡️ Security Considerations

- **API Key**: Keep your `.env` file secure, never commit to version control
- **File Validation**: PDF files are validated before processing
- **Size Limits**: Configurable maximum file size (default 10MB)
- **CORS**: Configured to allow specific frontend origins only

## 📊 Monitoring

### Health Check
```bash
curl http://localhost:8000/health
```

### Statistics
```bash
curl http://localhost:8000/api/stats
```

## 🐛 Troubleshooting

### Import Errors
If you get import errors, ensure you're in the backend directory and virtual environment is activated:
```bash
cd backend
.\venv\Scripts\activate  # Windows
python main.py
```

### ChromaDB Errors
If ChromaDB fails to initialize:
```bash
# Delete and recreate the database
rm -rf chroma_db
python main.py
```

### API Key Issues
If Gemini API returns errors:
1. Verify your API key in `.env`
2. Check API quota at: https://aistudio.google.com/app/apikey
3. Ensure the key has proper permissions

### PDF Extraction Issues
If text extraction fails:
- Ensure the PDF is not encrypted
- Check if the PDF contains actual text (not scanned images)
- Verify the file is a valid PDF

## 🧪 Testing

Run tests with pytest:
```bash
pytest tests/
```

## 📝 API Documentation

Once the server is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## 🔮 Future Enhancements

- [ ] Support for multiple file formats (DOCX, TXT)
- [ ] User authentication and authorization
- [ ] Document versioning
- [ ] Advanced analytics dashboard
- [ ] Multi-language support
- [ ] OCR for scanned documents
- [ ] Webhook notifications
- [ ] Export reports (PDF, Excel)

## 📞 Support

For issues or questions:
1. Check the logs in the console
2. Review API documentation at `/docs`
3. Verify all dependencies are installed
4. Ensure Gemini API key is valid

## 📄 License

This project is part of the Agent Link Studio application.

---

**Note**: This backend is designed to work with the frontend React application. Ensure both are running for full functionality.
