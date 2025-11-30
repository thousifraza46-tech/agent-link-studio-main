# Quick Start Guide - Policy Document Management System

## 🎯 Overview
This system allows companies to upload policy documents (PDFs) and query them using AI. The backend uses Google Gemini AI for intelligent document analysis and question answering.

## 🚀 Quick Start (Windows)

### Step 1: Start the Backend

Open a PowerShell terminal in the backend directory:

```powershell
cd backend
.\start.ps1
```

Or manually:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python main.py
```

The backend will start at: `http://localhost:8000`

### Step 2: Start the Frontend

Open another terminal in the project root:

```powershell
npm install  # If not already installed
npm run dev
```

The frontend will start at: `http://localhost:5173`

## 📋 Features

### Backend (Python + FastAPI)
- ✅ PDF upload and text extraction
- ✅ Gemini AI-powered document analysis
- ✅ RAG (Retrieval Augmented Generation) with ChromaDB
- ✅ Natural language question answering
- ✅ Document comparison
- ✅ Compliance checklist generation
- ✅ RESTful API with automatic documentation

### Frontend (React + TypeScript)
- ✅ Beautiful UI for uploading PDFs
- ✅ Document management interface
- ✅ Real-time upload progress
- ✅ File validation (PDF only, max 10MB)
- ✅ Company-based organization

## 🔑 API Key

Your Gemini API key is already configured in `backend/.env`:
```
GEMINI_API_KEY=AIzaSyDJUn3e8F9l-VMhFGXFoGwtTDyzhamKpJE
```

## 📚 API Documentation

Once the backend is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## 🧪 Testing the System

### 1. Test Backend Health
```powershell
curl http://localhost:8000/health
```

### 2. Upload a Test Document
1. Go to http://localhost:5173/policies
2. Enter your company name
3. Upload a PDF file
4. Wait for analysis

### 3. Query Documents
Use the API:
```powershell
curl -X POST "http://localhost:8000/api/query" `
  -F "question=What is the vacation policy?" `
  -F "company_name=Your Company"
```

## 📁 Directory Structure

```
agent-link-studio-main/
├── backend/                    # Python Backend
│   ├── main.py                # FastAPI app
│   ├── .env                   # Configuration (API key)
│   ├── requirements.txt       # Python dependencies
│   ├── models/                # AI models
│   ├── utils/                 # Utilities
│   ├── uploads/               # Uploaded PDFs
│   ├── chroma_db/            # Vector database
│   └── start.ps1             # Startup script
│
└── src/                       # React Frontend
    ├── pages/
    │   └── CompanyPolicies.tsx
    └── lib/
        └── api.ts             # Backend API client
```

## 🔧 Configuration

### Backend (.env)
```env
GEMINI_API_KEY=your_api_key_here
HOST=0.0.0.0
PORT=8000
MAX_FILE_SIZE_MB=10
ALLOWED_ORIGINS=http://localhost:5173
```

### Frontend
Add to your `.env` (optional):
```env
VITE_API_URL=http://localhost:8000
```

## 🎨 Using the Frontend

1. **Navigate to Policies Page**
   - Click "Upload Policies" in the navigation
   - Or go to: http://localhost:5173/policies

2. **Upload Documents**
   - Enter your company name
   - Select PDF files (max 10MB each)
   - Multiple files supported
   - Wait for automatic analysis

3. **View Documents**
   - See all uploaded documents
   - Download or delete as needed
   - View file size and page count

## 💡 Advanced Features

### Query API Usage
```typescript
import { policyAPI } from '@/lib/api';

// Upload document
const result = await policyAPI.uploadDocument(file, 'Acme Corp');

// Query documents
const answer = await policyAPI.queryDocuments(
  'What is the remote work policy?',
  'Acme Corp'
);

// Analyze document
const analysis = await policyAPI.analyzeDocument(documentId);

// Compare documents
const comparison = await policyAPI.compareDocuments(doc1Id, doc2Id);
```

### Backend API Examples

```bash
# Upload
curl -X POST http://localhost:8000/api/upload \
  -F "file=@policy.pdf" \
  -F "company_name=Acme Corp"

# Query
curl -X POST http://localhost:8000/api/query \
  -F "question=What is the PTO policy?" \
  -F "company_name=Acme Corp"

# List documents
curl http://localhost:8000/api/documents

# Get statistics
curl http://localhost:8000/api/stats
```

## 🐛 Troubleshooting

### Backend Issues

**Port already in use:**
```powershell
# Change port in backend/.env
PORT=8001
```

**Import errors:**
```powershell
cd backend
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**Gemini API errors:**
- Check API key in `.env`
- Verify quota at: https://aistudio.google.com/app/apikey

### Frontend Issues

**Cannot connect to backend:**
- Ensure backend is running on port 8000
- Check CORS settings in backend/.env
- Verify VITE_API_URL in frontend .env

**Upload fails:**
- Check file is PDF format
- Verify file size < 10MB
- Ensure backend is running

## 📊 Monitoring

### View Logs
Backend logs show in the terminal:
- Upload progress
- Query processing
- Error messages

### Check Statistics
```bash
curl http://localhost:8000/api/stats
```

Returns:
- Total documents
- Documents per company
- Vector database stats
- Storage used

## 🔐 Security Notes

1. **API Key**: Keep `.env` secure, never commit to git
2. **File Validation**: Only PDFs accepted, size limits enforced
3. **CORS**: Configured for local development only
4. **Production**: Update CORS settings for production URLs

## 📝 Next Steps

1. ✅ Start both backend and frontend
2. ✅ Upload your first policy document
3. ✅ Try querying the document
4. ✅ Explore API documentation at /docs
5. ✅ Review analysis results

## 🎓 Learning Resources

- **FastAPI Docs**: https://fastapi.tiangolo.com/
- **Gemini AI**: https://ai.google.dev/
- **ChromaDB**: https://docs.trychroma.com/
- **React Query**: https://tanstack.com/query/latest

## 🌟 Features in Action

### Perception Model Capabilities:
- 📄 Document summarization
- 🔍 Key policy extraction
- ⚖️ Compliance identification
- ✅ Action item detection
- 📊 Policy comparison
- 🎯 Role-based summaries
- 🔎 Gap analysis

### RAG Model Features:
- 🧠 Semantic search
- 📚 Context-aware answers
- 🔗 Source citation
- 💾 Persistent storage
- ⚡ Fast retrieval

## 💬 Support

If you encounter issues:
1. Check backend logs in terminal
2. Visit API docs: http://localhost:8000/docs
3. Verify all dependencies installed
4. Ensure Python 3.8+ installed
5. Check Gemini API key is valid

---

**Happy Document Management! 🚀**
