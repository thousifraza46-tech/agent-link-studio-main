"""
Simplified FastAPI application for Agent Link Studio
Direct Gemini integration without orchestration overhead
"""

from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from typing import Dict, Any, Optional, List
import os
import logging
from datetime import datetime
from dotenv import load_dotenv
import google.generativeai as genai
import numpy as np
import chromadb
from chromadb.config import Settings
import json
import uuid

from utils.web_scraper import WebContentExtractor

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
    title="Agent Link Studio API",
    description="Simplified AI assistant with website knowledge base",
    version="2.0.0"
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = "gemini-2.5-flash"

# Initialize Gemini with safety settings
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
    
    # Configure safety settings to prevent content blocking
    safety_settings = [
        {
            "category": "HARM_CATEGORY_HARASSMENT",
            "threshold": "BLOCK_NONE",
        },
        {
            "category": "HARM_CATEGORY_HATE_SPEECH",
            "threshold": "BLOCK_NONE",
        },
        {
            "category": "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            "threshold": "BLOCK_NONE",
        },
        {
            "category": "HARM_CATEGORY_DANGEROUS_CONTENT",
            "threshold": "BLOCK_NONE",
        },
    ]
    
    gemini_model = genai.GenerativeModel(
        GEMINI_MODEL,
        safety_settings=safety_settings
    )
    logger.info(f"Initialized Gemini model: {GEMINI_MODEL} with safety settings disabled")
else:
    gemini_model = None
    logger.warning("No Gemini API key found")

# Initialize web scraper
web_scraper = WebContentExtractor()

# In-memory storage for indexed websites with embeddings
# Structure: {url: {content: str, metadata: dict, chunks: [{text: str, embedding: list}]}}
indexed_urls: Dict[str, Dict[str, Any]] = {}

# In-memory storage for tasks
# Structure: {task_id: {title, description, created_at, due_date, priority, status, category, ai_notes}}
tasks_storage: Dict[str, Dict[str, Any]] = {}
task_counter = 0

# In-memory storage for knowledge base documents
# Structure: {doc_id: {title, content, category, chunks: [{text, embedding}], metadata}}
knowledge_base: Dict[str, Dict[str, Any]] = {}
doc_counter = 0

# Initialize ChromaDB for Receptionist Agent
chroma_client = chromadb.Client(Settings(
    anonymized_telemetry=False,
    allow_reset=True
))

# Create collections for receptionist
try:
    receptionist_calls_collection = chroma_client.get_or_create_collection(
        name="receptionist_calls",
        metadata={"description": "Call transcripts and summaries"}
    )
    receptionist_entities_collection = chroma_client.get_or_create_collection(
        name="receptionist_entities",
        metadata={"description": "Extracted caller information"}
    )
    logger.info("ChromaDB collections initialized for Receptionist Agent")
except Exception as e:
    logger.error(f"Failed to initialize ChromaDB: {str(e)}")
    receptionist_calls_collection = None
    receptionist_entities_collection = None

# Create collection for meeting scheduler
try:
    meetings_collection = chroma_client.get_or_create_collection(
        name="meetings",
        metadata={"description": "Scheduled meetings with semantic search"}
    )
    logger.info("ChromaDB collection initialized for Meeting Scheduler")
except Exception as e:
    logger.error(f"Failed to initialize meetings collection: {str(e)}")
    meetings_collection = None

logger.info("Application initialized successfully")


def chunk_text(text: str, chunk_size: int = 800, overlap: int = 100) -> List[str]:
    """Split text into overlapping chunks for better retrieval"""
    chunks = []
    start = 0
    text_len = len(text)
    
    while start < text_len:
        end = start + chunk_size
        chunk = text[start:end]
        
        # Try to break at sentence boundary
        if end < text_len:
            last_period = chunk.rfind('.')
            last_newline = chunk.rfind('\n')
            break_point = max(last_period, last_newline)
            
            if break_point > chunk_size // 2:
                chunk = chunk[:break_point + 1]
                end = start + len(chunk)
        
        chunks.append(chunk.strip())
        start = end - overlap
    
    return chunks


def generate_embedding(text: str) -> List[float]:
    """Generate embedding for text using Gemini embedding model"""
    try:
        result = genai.embed_content(
            model="models/text-embedding-004",
            content=text,
            task_type="retrieval_document"
        )
        return result['embedding']
    except Exception as e:
        logger.error(f"Error generating embedding: {str(e)}")
        return None


def cosine_similarity(vec1: List[float], vec2: List[float]) -> float:
    """Calculate cosine similarity between two vectors"""
    vec1 = np.array(vec1)
    vec2 = np.array(vec2)
    return np.dot(vec1, vec2) / (np.linalg.norm(vec1) * np.linalg.norm(vec2))


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "Agent Link Studio API",
        "version": "2.0.0",
        "status": "operational",
        "indexed_pages": len(indexed_urls)
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "gemini_available": gemini_model is not None,
        "indexed_pages": len(indexed_urls)
    }


@app.post("/api/index-website")
async def index_website(data: Dict[str, Any] = Body(...)):
    """
    Index a website for knowledge base queries
    
    Args:
        url: Website URL to index
        max_pages: Maximum number of pages to crawl (default: 10)
    """
    try:
        url = data.get("url")
        max_pages = data.get("max_pages", 10)
        
        if not url:
            raise HTTPException(status_code=400, detail="URL is required")
        
        # Crawl website
        pages = web_scraper.crawl_website(url, max_pages=max_pages)
        
        total_chunks = 0
        # Process and store indexed content with embeddings
        for page in pages:
            # Chunk the content
            chunks = chunk_text(page['content'], chunk_size=800, overlap=100)
            
            # Generate embeddings for each chunk
            chunk_data = []
            for text_chunk in chunks:
                embedding = generate_embedding(text_chunk)
                if embedding:
                    chunk_data.append({
                        'text': text_chunk,
                        'embedding': embedding
                    })
                    total_chunks += 1
            
            indexed_urls[page['url']] = {
                'content': page['content'],
                'metadata': page['metadata'],
                'word_count': page['word_count'],
                'chunks': chunk_data,
                'indexed_at': datetime.now().isoformat()
            }
        
        logger.info(f"Indexed {len(pages)} pages with {total_chunks} chunks from {url}")
        
        return {
            "success": True,
            "pages_indexed": len(pages),
            "total_chunks": total_chunks,
            "total_words": sum(p['word_count'] for p in pages),
            "urls": [p['url'] for p in pages],
            "message": f"Successfully indexed {len(pages)} pages with {total_chunks} semantic chunks"
        }
        
    except Exception as e:
        logger.error(f"Error indexing website: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/query")
async def query_knowledge_base(data: Dict[str, Any] = Body(...)):
    """
    Query the indexed knowledge base
    
    Args:
        query: Question to ask
        mode: Query mode (default: web_search)
    """
    try:
        query = data.get("query")
        
        if not query:
            raise HTTPException(status_code=400, detail="Query is required")
        
        if not gemini_model:
            raise HTTPException(status_code=503, detail="Gemini API not available")
        
        if not indexed_urls:
            return {
                "success": False,
                "error": "No websites have been indexed yet. Please index a website first.",
                "ai_answer": None
            }
        
        logger.info(f"Query: {query}")
        logger.info(f"Indexed URLs: {len(indexed_urls)}")
        
        # Generate query embedding for semantic search
        query_embedding = generate_embedding(query)
        
        if not query_embedding:
            raise HTTPException(status_code=500, detail="Failed to generate query embedding")
        
        # Find most relevant chunks using cosine similarity
        all_chunks = []
        for url, content_data in indexed_urls.items():
            if 'chunks' in content_data:
                for chunk in content_data['chunks']:
                    similarity = cosine_similarity(query_embedding, chunk['embedding'])
                    
                    # Filter out low relevance chunks (threshold: 0.30)
                    if similarity < 0.30:
                        continue
                    
                    all_chunks.append({
                        'text': chunk['text'],
                        'similarity': similarity,
                        'url': url,
                        'title': content_data['metadata'].get('title', 'Unknown')
                    })
        
        # Sort by similarity and get top 3 chunks
        all_chunks.sort(key=lambda x: x['similarity'], reverse=True)
        top_chunks = all_chunks[:3]
        
        logger.info(f"Found {len(all_chunks)} relevant chunks (score > 0.30), using top 3 with similarities: {[c['similarity'] for c in top_chunks]}")
        
        # Build context from most relevant chunks
        contexts = []
        for chunk in top_chunks:
            contexts.append(f"From {chunk['url']}:\n{chunk['text']}")
        
        combined_context = "\n\n".join(contexts)[:2500]  # Max 2500 chars
        
        # Generate response with Gemini
        prompt = f"""Answer this question briefly in 2-3 sentences: {query}

Context:
{combined_context}

Answer concisely based only on the given information."""
        
        try:
            # Safety settings for this specific call
            safety_settings = [
                {"category": "HARM_CATEGORY_HARASSMENT", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_SEXUALLY_EXPLICIT", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_NONE"},
            ]
            
            response = gemini_model.generate_content(
                prompt,
                generation_config={
                    "temperature": 0.7,
                    "max_output_tokens": 200,
                },
                safety_settings=safety_settings
            )
            
            # Debug: Log the full response structure
            logger.info(f"Gemini response structure: {response}")
            
            # Debug: Log candidates specifically
            if hasattr(response, 'candidates'):
                import json
                try:
                    # Convert candidates to dict for JSON serialization
                    candidates_data = []
                    for candidate in response.candidates:
                        candidate_dict = {
                            'content': str(candidate.content) if hasattr(candidate, 'content') else None,
                            'finish_reason': str(candidate.finish_reason) if hasattr(candidate, 'finish_reason') else None,
                            'safety_ratings': str(candidate.safety_ratings) if hasattr(candidate, 'safety_ratings') else None,
                        }
                        candidates_data.append(candidate_dict)
                    logger.info(f"Candidates JSON: {json.dumps(candidates_data, indent=2)}")
                except Exception as e:
                    logger.error(f"Error serializing candidates: {e}")
            
            # Handle Gemini response
            ai_answer = ""
            
            # Check if response has candidates
            if hasattr(response, 'candidates') and response.candidates:
                candidate = response.candidates[0]
                
                # Check if candidate has content
                if hasattr(candidate, 'content') and candidate.content:
                    # Check if content has parts
                    if hasattr(candidate.content, 'parts') and candidate.content.parts:
                        for part in candidate.content.parts:
                            if hasattr(part, 'text'):
                                ai_answer += part.text
            
            # Fallback: try direct text accessor
            if not ai_answer:
                try:
                    ai_answer = response.text
                except:
                    pass
            
            # Final fallback
            if not ai_answer:
                logger.warning(f"No text in Gemini response. Response: {response}")
                ai_answer = "I found relevant information but couldn't generate a proper response. Please try rephrasing your question."
                
            logger.info(f"AI answer generated: {ai_answer[:100]}...")
            
        except Exception as e:
            logger.error(f"Error generating AI answer: {str(e)}")
            ai_answer = "Unable to generate answer. Please try rephrasing your question."
        
        return {
            "success": True,
            "query": query,
            "ai_answer": ai_answer,
            "indexed_urls_count": len(indexed_urls)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error querying knowledge base: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/chat")
async def chat(data: Dict[str, Any] = Body(...)):
    """
    General chat with AI (for voice assistant)
    
    Args:
        message: User message
        context: Optional conversation context
    """
    try:
        message = data.get("message")
        context = data.get("context", "")
        
        if not message:
            raise HTTPException(status_code=400, detail="Message is required")
        
        if not gemini_model:
            raise HTTPException(status_code=503, detail="Gemini API not available")
        
        # Build prompt with context if provided
        if context:
            prompt = f"{context}\n\nUser: {message}\n\nAssistant:"
        else:
            prompt = message
        
        try:
            response = gemini_model.generate_content(
                prompt,
                generation_config={
                    "temperature": 0.9,
                    "max_output_tokens": 500,
                }
            )
            ai_response = response.text
            
        except Exception as e:
            logger.error(f"Error generating chat response: {str(e)}")
            ai_response = "I'm having trouble responding right now. Please try again."
        
        return {
            "success": True,
            "message": message,
            "response": ai_response
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in chat: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/indexed")
async def get_indexed_urls():
    """Get all indexed website URLs"""
    return {
        "total": len(indexed_urls),
        "urls": [
            {
                "url": url,
                "title": data['metadata'].get('title', ''),
                "word_count": data['word_count'],
                "indexed_at": data['indexed_at']
            }
            for url, data in indexed_urls.items()
        ]
    }


@app.delete("/api/indexed")
async def clear_indexed_urls():
    """Clear all indexed website URLs"""
    count = len(indexed_urls)
    indexed_urls.clear()
    
    return {
        "success": True,
        "message": f"Cleared {count} indexed URLs",
        "cleared_count": count
    }


# ==================== TASK AGENT ENDPOINTS ====================

@app.post("/api/tasks/create")
async def create_task(task_data: Dict[str, Any] = Body(...)):
    """Create a new task"""
    global task_counter
    
    try:
        task_counter += 1
        task_id = f"task_{task_counter}_{int(datetime.now().timestamp())}"
        
        task = {
            "task_id": task_id,
            "title": task_data.get("title", "Untitled Task"),
            "description": task_data.get("description", ""),
            "created_at": datetime.now().isoformat(),
            "due_date": task_data.get("due_date"),
            "priority": task_data.get("priority", "medium"),
            "status": task_data.get("status", "pending"),
            "category": task_data.get("category", "personal"),
            "ai_notes": task_data.get("ai_notes", "")
        }
        
        tasks_storage[task_id] = task
        logger.info(f"Created task: {task_id} - {task['title']}")
        
        return {
            "success": True,
            "task": task,
            "message": "Task created successfully"
        }
        
    except Exception as e:
        logger.error(f"Error creating task: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/tasks")
async def get_tasks(
    status: Optional[str] = None,
    category: Optional[str] = None,
    priority: Optional[str] = None
):
    """Get all tasks with optional filters"""
    try:
        filtered_tasks = list(tasks_storage.values())
        
        if status:
            filtered_tasks = [t for t in filtered_tasks if t["status"] == status]
        if category:
            filtered_tasks = [t for t in filtered_tasks if t["category"] == category]
        if priority:
            filtered_tasks = [t for t in filtered_tasks if t["priority"] == priority]
        
        # Sort by created_at descending
        filtered_tasks.sort(key=lambda x: x["created_at"], reverse=True)
        
        return {
            "success": True,
            "tasks": filtered_tasks,
            "count": len(filtered_tasks)
        }
        
    except Exception as e:
        logger.error(f"Error retrieving tasks: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/tasks/update")
async def update_task(update_data: Dict[str, Any] = Body(...)):
    """Update an existing task"""
    try:
        task_id = update_data.get("task_id")
        if not task_id or task_id not in tasks_storage:
            raise HTTPException(status_code=404, detail="Task not found")
        
        task = tasks_storage[task_id]
        
        # Update allowed fields
        if "title" in update_data:
            task["title"] = update_data["title"]
        if "description" in update_data:
            task["description"] = update_data["description"]
        if "due_date" in update_data:
            task["due_date"] = update_data["due_date"]
        if "priority" in update_data:
            task["priority"] = update_data["priority"]
        if "status" in update_data:
            task["status"] = update_data["status"]
        if "category" in update_data:
            task["category"] = update_data["category"]
        if "ai_notes" in update_data:
            task["ai_notes"] = update_data["ai_notes"]
        
        logger.info(f"Updated task: {task_id}")
        
        return {
            "success": True,
            "task": task,
            "message": "Task updated successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating task: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/tasks/delete")
async def delete_task(delete_data: Dict[str, Any] = Body(...)):
    """Delete a task"""
    try:
        task_id = delete_data.get("task_id")
        if not task_id or task_id not in tasks_storage:
            raise HTTPException(status_code=404, detail="Task not found")
        
        deleted_task = tasks_storage.pop(task_id)
        logger.info(f"Deleted task: {task_id}")
        
        return {
            "success": True,
            "deleted_task": deleted_task,
            "message": "Task deleted successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting task: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/task-agent/message")
async def task_agent_message(request_data: Dict[str, Any] = Body(...)):
    """
    Main Task Agent endpoint - processes user messages and returns AI responses with structured task actions
    """
    try:
        user_message = request_data.get("message", "").strip()
        if not user_message:
            raise HTTPException(status_code=400, detail="Message cannot be empty")
        
        # Get current tasks for context
        all_tasks = list(tasks_storage.values())
        tasks_summary = []
        for task in all_tasks:
            tasks_summary.append({
                "task_id": task["task_id"],
                "title": task["title"],
                "status": task["status"],
                "priority": task["priority"],
                "due_date": task["due_date"],
                "category": task["category"]
            })
        
        # Build AI prompt
        system_prompt = """You are a helpful Task Agent assistant. Your job is to help users manage their tasks.

When a user sends a message, you must:
1. Understand their intent
2. Classify it as one of: create_task, retrieve_tasks, update_task, complete_task, delete_task, analyze_tasks, general_chat
3. Respond with a natural language message AND a structured JSON action

IMPORTANT: Always include both:
- A friendly natural language response
- A JSON block with the action (even if action is "general_chat")

Available actions:
- create_task: User wants to create a new task
- retrieve_tasks: User asks about their tasks
- update_task: User wants to modify a task
- complete_task: User wants to mark a task as done
- delete_task: User wants to remove a task
- analyze_tasks: User wants insights/summary
- general_chat: General conversation

Response format:
```json
{
  "action": "create_task",
  "message": "Sure! I've created the task for you.",
  "task": {
    "title": "Task title",
    "description": "Task description",
    "due_date": "2025-12-31" or null,
    "priority": "low" or "medium" or "high",
    "category": "work" or "personal" or "study",
    "ai_notes": "Any helpful AI suggestions"
  }
}
```

For update/complete/delete actions, include "task_id" field.
For retrieve/analyze, include "filter" field if applicable.

Current tasks:
""" + str(tasks_summary)

        try:
            # Call Gemini
            safety_settings = [
                {"category": "HARM_CATEGORY_HARASSMENT", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_SEXUALLY_EXPLICIT", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_NONE"},
            ]
            
            full_prompt = f"{system_prompt}\n\nUser: {user_message}\n\nRespond with JSON format as specified."
            
            response = gemini_model.generate_content(
                full_prompt,
                generation_config={
                    "temperature": 0.7,
                    "max_output_tokens": 500,
                },
                safety_settings=safety_settings
            )
            
            # Extract response text
            ai_response = ""
            if hasattr(response, 'candidates') and response.candidates:
                candidate = response.candidates[0]
                if hasattr(candidate, 'content') and candidate.content:
                    if hasattr(candidate.content, 'parts') and candidate.content.parts:
                        for part in candidate.content.parts:
                            if hasattr(part, 'text'):
                                ai_response += part.text
            
            if not ai_response:
                try:
                    ai_response = response.text
                except:
                    ai_response = '{"action": "general_chat", "message": "I\'m here to help! What would you like to do?"}'
            
            logger.info(f"Task Agent AI Response: {ai_response[:200]}")
            
            # Parse JSON from response
            import json
            import re
            
            # Extract JSON block
            json_match = re.search(r'```json\s*(\{.*?\})\s*```', ai_response, re.DOTALL)
            if not json_match:
                json_match = re.search(r'(\{.*?\})', ai_response, re.DOTALL)
            
            if json_match:
                action_data = json.loads(json_match.group(1))
            else:
                action_data = {
                    "action": "general_chat",
                    "message": ai_response
                }
            
            return {
                "success": True,
                "ai_response": ai_response,
                "action_data": action_data,
                "tasks_count": len(all_tasks)
            }
            
        except Exception as e:
            logger.error(f"Error calling Gemini for task agent: {str(e)}")
            return {
                "success": True,
                "ai_response": "I'm here to help with your tasks! You can create tasks, check your task list, mark tasks complete, or ask me anything about task management.",
                "action_data": {
                    "action": "general_chat",
                    "message": "Error processing request, but I'm ready to help!"
                },
                "tasks_count": len(all_tasks)
            }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in task agent message: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== KNOWLEDGE ASSISTANT ENDPOINTS ====================

@app.get("/api/knowledge/help-topics")
async def get_help_topics():
    """Get available help topics/categories"""
    topics = {
        "hr": {"name": "HR Policy", "count": 0},
        "it": {"name": "IT Support", "count": 0},
        "finance": {"name": "Finance", "count": 0},
        "admin": {"name": "Administration", "count": 0},
        "general": {"name": "General", "count": 0},
    }
    
    # Count documents per category
    for doc in knowledge_base.values():
        category = doc.get("category", "general")
        if category in topics:
            topics[category]["count"] += 1
    
    return {
        "success": True,
        "topics": topics,
        "total_documents": len(knowledge_base)
    }


@app.post("/api/knowledge/index-url")
async def index_knowledge_url(request_data: Dict[str, Any] = Body(...)):
    """Index a URL into the knowledge base"""
    global doc_counter
    
    try:
        url = request_data.get("url", "").strip()
        category = request_data.get("category", "general")
        max_pages = request_data.get("max_pages", 10)
        
        if not url:
            raise HTTPException(status_code=400, detail="URL is required")
        
        logger.info(f"Indexing URL for knowledge base: {url}")
        
        # Crawl the website
        content_data = web_scraper.crawl_website(url, max_pages=max_pages)
        
        if not content_data or not content_data.get("content"):
            raise HTTPException(status_code=400, detail="Failed to extract content from URL")
        
        # Chunk the content
        content = content_data["content"]
        chunks = chunk_text(content, chunk_size=800, overlap=100)
        
        logger.info(f"Created {len(chunks)} chunks from URL content")
        
        # Generate embeddings for each chunk
        chunk_data = []
        for text_chunk in chunks:
            if len(text_chunk.strip()) < 50:
                continue
            
            embedding = generate_embedding(text_chunk)
            if embedding:
                chunk_data.append({
                    "text": text_chunk,
                    "embedding": embedding
                })
        
        # Store in knowledge base
        doc_counter += 1
        doc_id = f"doc_{doc_counter}_{int(datetime.now().timestamp())}"
        
        knowledge_base[doc_id] = {
            "doc_id": doc_id,
            "title": content_data["metadata"].get("title", url),
            "source": url,
            "category": category,
            "content": content,
            "chunks": chunk_data,
            "indexed_at": datetime.now().isoformat(),
            "chunk_count": len(chunk_data),
            "metadata": content_data["metadata"]
        }
        
        logger.info(f"Indexed URL {url} with {len(chunk_data)} chunks into knowledge base")
        
        return {
            "success": True,
            "doc_id": doc_id,
            "title": knowledge_base[doc_id]["title"],
            "chunks_indexed": len(chunk_data),
            "category": category,
            "message": f"Successfully indexed {len(chunk_data)} knowledge chunks from URL"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error indexing URL for knowledge base: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/knowledge/index-pdf")
async def index_knowledge_pdf(request_data: Dict[str, Any] = Body(...)):
    """Index PDF content into knowledge base"""
    global doc_counter
    
    try:
        # For now, accept text content directly (PDF parsing can be added later)
        title = request_data.get("title", "Untitled Document")
        content = request_data.get("content", "")
        category = request_data.get("category", "general")
        
        if not content:
            raise HTTPException(status_code=400, detail="Content is required")
        
        # Chunk the content
        chunks = chunk_text(content, chunk_size=800, overlap=100)
        
        logger.info(f"Created {len(chunks)} chunks from PDF content")
        
        # Generate embeddings
        chunk_data = []
        for text_chunk in chunks:
            if len(text_chunk.strip()) < 50:
                continue
            
            embedding = generate_embedding(text_chunk)
            if embedding:
                chunk_data.append({
                    "text": text_chunk,
                    "embedding": embedding
                })
        
        # Store in knowledge base
        doc_counter += 1
        doc_id = f"doc_{doc_counter}_{int(datetime.now().timestamp())}"
        
        knowledge_base[doc_id] = {
            "doc_id": doc_id,
            "title": title,
            "source": "uploaded_document",
            "category": category,
            "content": content,
            "chunks": chunk_data,
            "indexed_at": datetime.now().isoformat(),
            "chunk_count": len(chunk_data),
            "metadata": {"type": "document", "title": title}
        }
        
        logger.info(f"Indexed document '{title}' with {len(chunk_data)} chunks")
        
        return {
            "success": True,
            "doc_id": doc_id,
            "title": title,
            "chunks_indexed": len(chunk_data),
            "category": category,
            "message": f"Successfully indexed {len(chunk_data)} knowledge chunks"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error indexing PDF: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/knowledge/query")
async def knowledge_assistant_query(request_data: Dict[str, Any] = Body(...)):
    """
    Main Knowledge Assistant endpoint - RAG pipeline
    """
    try:
        query = request_data.get("query", "").strip()
        category_filter = request_data.get("category")
        top_k = request_data.get("top_k", 5)
        
        if not query:
            raise HTTPException(status_code=400, detail="Query cannot be empty")
        
        logger.info(f"Knowledge Assistant Query: {query}")
        logger.info(f"Knowledge base size: {len(knowledge_base)} documents")
        
        if len(knowledge_base) == 0:
            return {
                "success": True,
                "answer": "The knowledge base is currently empty. Please index some documents or URLs first.",
                "sources": [],
                "knowledge_base_size": 0
            }
        
        # Generate embedding for query
        query_embedding = generate_embedding(query)
        if not query_embedding:
            raise HTTPException(status_code=500, detail="Failed to generate query embedding")
        
        # Search across all documents
        all_chunks = []
        for doc_id, doc_data in knowledge_base.items():
            # Apply category filter if specified
            if category_filter and doc_data.get("category") != category_filter:
                continue
            
            for chunk in doc_data.get("chunks", []):
                similarity = cosine_similarity(query_embedding, chunk["embedding"])
                
                # Lower threshold for knowledge base (0.25)
                if similarity < 0.25:
                    continue
                
                all_chunks.append({
                    "text": chunk["text"],
                    "similarity": similarity,
                    "doc_id": doc_id,
                    "title": doc_data.get("title", "Unknown"),
                    "category": doc_data.get("category", "general"),
                    "source": doc_data.get("source", "")
                })
        
        # Sort by similarity and get top K
        all_chunks.sort(key=lambda x: x["similarity"], reverse=True)
        top_chunks = all_chunks[:top_k]
        
        logger.info(f"Found {len(all_chunks)} relevant chunks, using top {len(top_chunks)} with similarities: {[round(c['similarity'], 3) for c in top_chunks]}")
        
        if not top_chunks:
            return {
                "success": True,
                "answer": "I don't have information on this topic in the knowledge base. Please try rephrasing your question or contact your manager.",
                "sources": [],
                "knowledge_base_size": len(knowledge_base)
            }
        
        # Build context from retrieved chunks
        context_parts = []
        sources = []
        
        for i, chunk in enumerate(top_chunks, 1):
            context_parts.append(f"[Source {i}] {chunk['text']}")
            sources.append({
                "title": chunk["title"],
                "category": chunk["category"],
                "source": chunk["source"],
                "similarity": round(chunk["similarity"], 3)
            })
        
        combined_context = "\n\n".join(context_parts)[:3000]  # Max 3000 chars
        
        # Generate answer with Gemini
        system_prompt = """You are an expert company Knowledge Assistant for employees.

Your job is to answer employee questions using ONLY the provided context from company documents.

Rules:
1. Use ONLY the information in the provided context
2. If the context doesn't contain the answer, say: "I don't have information on this topic in the knowledge base."
3. Never hallucinate or make up information
4. Be clear, direct, and helpful
5. Provide step-by-step answers when appropriate
6. Cite source numbers [Source 1], [Source 2] when relevant

Context:
{context}

Employee Question: {query}

Answer:"""
        
        prompt = system_prompt.format(context=combined_context, query=query)
        
        try:
            safety_settings = [
                {"category": "HARM_CATEGORY_HARASSMENT", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_SEXUALLY_EXPLICIT", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_NONE"},
            ]
            
            response = gemini_model.generate_content(
                prompt,
                generation_config={
                    "temperature": 0.3,  # Lower temperature for factual answers
                    "max_output_tokens": 500,
                },
                safety_settings=safety_settings
            )
            
            # Extract answer
            answer = ""
            if hasattr(response, 'candidates') and response.candidates:
                candidate = response.candidates[0]
                if hasattr(candidate, 'content') and candidate.content:
                    if hasattr(candidate.content, 'parts') and candidate.content.parts:
                        for part in candidate.content.parts:
                            if hasattr(part, 'text'):
                                answer += part.text
            
            if not answer:
                try:
                    answer = response.text
                except:
                    answer = "I found relevant information but couldn't generate a proper response."
            
            logger.info(f"Knowledge Assistant answered successfully")
            
            return {
                "success": True,
                "answer": answer,
                "sources": sources,
                "knowledge_base_size": len(knowledge_base),
                "chunks_used": len(top_chunks)
            }
            
        except Exception as e:
            logger.error(f"Error generating answer: {str(e)}")
            return {
                "success": True,
                "answer": "I found relevant information but encountered an error generating the response. Please try again.",
                "sources": sources,
                "knowledge_base_size": len(knowledge_base)
            }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in knowledge assistant query: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/knowledge/documents")
async def get_knowledge_documents(category: Optional[str] = None):
    """Get all indexed knowledge documents"""
    try:
        documents = []
        
        for doc_id, doc_data in knowledge_base.items():
            if category and doc_data.get("category") != category:
                continue
            
            documents.append({
                "doc_id": doc_id,
                "title": doc_data.get("title"),
                "category": doc_data.get("category"),
                "source": doc_data.get("source"),
                "chunk_count": doc_data.get("chunk_count"),
                "indexed_at": doc_data.get("indexed_at")
            })
        
        return {
            "success": True,
            "documents": documents,
            "total": len(documents)
        }
        
    except Exception as e:
        logger.error(f"Error getting knowledge documents: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/knowledge/document/{doc_id}")
async def delete_knowledge_document(doc_id: str):
    """Delete a document from knowledge base"""
    try:
        if doc_id not in knowledge_base:
            raise HTTPException(status_code=404, detail="Document not found")
        
        deleted_doc = knowledge_base.pop(doc_id)
        
        return {
            "success": True,
            "message": f"Deleted document: {deleted_doc.get('title')}",
            "doc_id": doc_id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting document: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== RECEPTIONIST AI VOICE AGENT ENDPOINTS ====================

@app.post("/api/receptionist/voice-input")
async def receptionist_voice_input(request_data: Dict[str, Any] = Body(...)):
    """
    Process transcribed voice input from receptionist call
    Returns AI response + extracted entities
    """
    try:
        transcript = request_data.get("transcript", "").strip()
        call_id = request_data.get("call_id")
        conversation_history = request_data.get("conversation_history", [])
        
        if not transcript:
            raise HTTPException(status_code=400, detail="Transcript cannot be empty")
        
        logger.info(f"Receptionist processing: {transcript[:100]}")
        
        # Build conversation context
        context = "\n".join([
            f"{'Caller' if msg['role'] == 'user' else 'Receptionist'}: {msg['content']}"
            for msg in conversation_history[-5:]  # Last 5 messages for context
        ])
        
        # System prompt for receptionist
        system_prompt = """You are a professional receptionist voice assistant for a company.

Your responsibilities:
1. Greet callers warmly and professionally
2. Understand their purpose (appointment, inquiry, complaint, information request)
3. Extract important details: caller name, phone number, email, reason for call
4. Answer questions politely
5. Offer to transfer to appropriate department
6. Take messages when needed

Response format:
You MUST respond with TWO parts:
1. Your natural spoken response (what you'll say to the caller)
2. A JSON block with extracted information

Example:
[RESPONSE]
Hello! Thank you for calling. I'd be happy to help you schedule an appointment. May I have your name and phone number please?

[EXTRACTED_INFO]
{
  "caller_name": "",
  "phone_number": "",
  "email": "",
  "intent": "appointment_booking",
  "message_summary": "Caller wants to schedule an appointment",
  "important_details": {
    "department": "general",
    "urgency": "normal"
  },
  "next_action": "collect_contact_details"
}

Rules:
- Keep responses SHORT (1-2 sentences) for voice conversation
- Be warm and professional
- Always ask follow-up questions to gather complete information
- Extract ANY information mentioned (name, phone, email, dates, times)
- Set intent to one of: appointment_booking, inquiry, complaint, information_request, transfer_request, message
- ALWAYS include the [EXTRACTED_INFO] JSON block

Previous conversation:
{context}

Current caller input: {transcript}

Your response:"""

        prompt = system_prompt.format(context=context, transcript=transcript)
        
        try:
            safety_settings = [
                {"category": "HARM_CATEGORY_HARASSMENT", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_SEXUALLY_EXPLICIT", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_NONE"},
            ]
            
            response = gemini_model.generate_content(
                prompt,
                generation_config={
                    "temperature": 0.7,
                    "max_output_tokens": 400,
                },
                safety_settings=safety_settings
            )
            
            # Extract response
            ai_response = ""
            if hasattr(response, 'candidates') and response.candidates:
                candidate = response.candidates[0]
                if hasattr(candidate, 'content') and candidate.content:
                    if hasattr(candidate.content, 'parts') and candidate.content.parts:
                        for part in candidate.content.parts:
                            if hasattr(part, 'text'):
                                ai_response += part.text
            
            if not ai_response:
                try:
                    ai_response = response.text
                except:
                    ai_response = "Hello, how may I help you today?"
            
            logger.info(f"Receptionist AI response: {ai_response[:150]}")
            
            # Parse response and extracted info
            import re
            
            # Extract the spoken response
            response_match = re.search(r'\[RESPONSE\](.*?)\[EXTRACTED_INFO\]', ai_response, re.DOTALL)
            spoken_response = response_match.group(1).strip() if response_match else ai_response.split('[EXTRACTED_INFO]')[0].strip()
            
            # Extract the JSON info
            extracted_info = {}
            json_match = re.search(r'\[EXTRACTED_INFO\]\s*(\{.*?\})', ai_response, re.DOTALL)
            if json_match:
                try:
                    extracted_info = json.loads(json_match.group(1))
                except:
                    extracted_info = {
                        "intent": "general_inquiry",
                        "message_summary": transcript[:100]
                    }
            else:
                # Fallback extraction
                extracted_info = {
                    "intent": "general_inquiry",
                    "message_summary": transcript[:100]
                }
            
            # If no spoken response found, use the whole thing minus JSON
            if not spoken_response or len(spoken_response) < 5:
                spoken_response = ai_response.split('[EXTRACTED_INFO]')[0].replace('[RESPONSE]', '').strip()
            
            if not spoken_response:
                spoken_response = "I understand. How else can I assist you?"
            
            return {
                "success": True,
                "response": spoken_response,
                "extracted_info": extracted_info,
                "call_id": call_id
            }
            
        except Exception as e:
            logger.error(f"Error generating receptionist response: {str(e)}")
            return {
                "success": True,
                "response": "I'm here to help. Could you please tell me how I can assist you?",
                "extracted_info": {"intent": "unknown", "message_summary": transcript[:100]},
                "call_id": call_id
            }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in receptionist voice input: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/receptionist/store")
async def store_receptionist_call(request_data: Dict[str, Any] = Body(...)):
    """
    Store call transcript and extracted entities in ChromaDB
    """
    try:
        call_id = request_data.get("call_id", str(uuid.uuid4()))
        full_transcript = request_data.get("transcript", "")
        extracted_entities = request_data.get("extracted_entities", {})
        call_summary = request_data.get("call_summary", "")
        duration = request_data.get("duration", 0)
        
        if not full_transcript:
            raise HTTPException(status_code=400, detail="Transcript is required")
        
        logger.info(f"Storing call {call_id} in ChromaDB")
        
        # Generate embedding for the full transcript
        transcript_embedding = generate_embedding(full_transcript)
        
        # Store in calls collection
        if receptionist_calls_collection and transcript_embedding:
            receptionist_calls_collection.add(
                ids=[call_id],
                embeddings=[transcript_embedding],
                documents=[full_transcript],
                metadatas=[{
                    "call_id": call_id,
                    "timestamp": datetime.now().isoformat(),
                    "duration": duration,
                    "summary": call_summary,
                    "intent": extracted_entities.get("intent", "unknown"),
                    "caller_name": extracted_entities.get("caller_name", ""),
                    "phone_number": extracted_entities.get("phone_number", "")
                }]
            )
        
        # Store entities separately
        if receptionist_entities_collection and extracted_entities:
            entity_id = f"{call_id}_entities"
            entity_text = json.dumps(extracted_entities)
            entity_embedding = generate_embedding(entity_text)
            
            if entity_embedding:
                receptionist_entities_collection.add(
                    ids=[entity_id],
                    embeddings=[entity_embedding],
                    documents=[entity_text],
                    metadatas=[{
                        "call_id": call_id,
                        "timestamp": datetime.now().isoformat(),
                        **extracted_entities
                    }]
                )
        
        logger.info(f"Successfully stored call {call_id}")
        
        return {
            "success": True,
            "call_id": call_id,
            "message": "Call data stored successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error storing call: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/receptionist/history")
async def get_receptionist_history(limit: int = 10):
    """
    Get recent call history from ChromaDB
    """
    try:
        if not receptionist_calls_collection:
            return {
                "success": True,
                "calls": [],
                "total": 0
            }
        
        # Get all calls
        results = receptionist_calls_collection.get(
            limit=limit,
            include=["documents", "metadatas"]
        )
        
        calls = []
        if results and results['ids']:
            for i, call_id in enumerate(results['ids']):
                metadata = results['metadatas'][i] if i < len(results['metadatas']) else {}
                calls.append({
                    "call_id": call_id,
                    "timestamp": metadata.get("timestamp"),
                    "duration": metadata.get("duration"),
                    "summary": metadata.get("summary"),
                    "intent": metadata.get("intent"),
                    "caller_name": metadata.get("caller_name"),
                    "phone_number": metadata.get("phone_number")
                })
        
        # Sort by timestamp descending
        calls.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
        
        return {
            "success": True,
            "calls": calls[:limit],
            "total": len(calls)
        }
        
    except Exception as e:
        logger.error(f"Error fetching call history: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/receptionist/search")
async def search_receptionist_calls(request_data: Dict[str, Any] = Body(...)):
    """
    Search call history by query
    """
    try:
        query = request_data.get("query", "").strip()
        n_results = request_data.get("n_results", 5)
        
        if not query or not receptionist_calls_collection:
            return {
                "success": True,
                "results": []
            }
        
        # Generate query embedding
        query_embedding = generate_embedding(query)
        if not query_embedding:
            raise HTTPException(status_code=500, detail="Failed to generate query embedding")
        
        # Search in ChromaDB
        results = receptionist_calls_collection.query(
            query_embeddings=[query_embedding],
            n_results=n_results,
            include=["documents", "metadatas", "distances"]
        )
        
        search_results = []
        if results and results['ids']:
            for i, call_id in enumerate(results['ids'][0]):
                metadata = results['metadatas'][0][i] if i < len(results['metadatas'][0]) else {}
                document = results['documents'][0][i] if i < len(results['documents'][0]) else ""
                distance = results['distances'][0][i] if i < len(results['distances'][0]) else 1.0
                
                search_results.append({
                    "call_id": call_id,
                    "timestamp": metadata.get("timestamp"),
                    "summary": metadata.get("summary"),
                    "intent": metadata.get("intent"),
                    "caller_name": metadata.get("caller_name"),
                    "transcript": document[:200] + "...",
                    "relevance": round(1 - distance, 3)
                })
        
        return {
            "success": True,
            "results": search_results
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error searching calls: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# MEETING SCHEDULER AGENT ENDPOINTS
# ============================================================================

@app.post("/api/meeting-scheduler/schedule")
async def schedule_meeting(data: Dict[str, Any] = Body(...)):
    """
    Schedule a meeting using natural language input
    Extracts: date, time, participants, purpose, duration, location
    Detects conflicts and suggests alternatives
    """
    try:
        user_input = data.get("input", "")
        user_timezone = data.get("timezone", "UTC")
        
        if not user_input:
            raise HTTPException(status_code=400, detail="Input is required")
        
        if not meetings_collection:
            raise HTTPException(status_code=503, detail="Meeting scheduler not initialized")
        
        # Use Gemini to extract meeting details
        extraction_prompt = f"""You are a meeting scheduling assistant. Extract meeting details from the user's request.

User input: "{user_input}"
User timezone: {user_timezone}
Current date/time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}

Extract and return a JSON object with these fields:
- title: meeting title/purpose (string)
- participants: list of participant names/emails (array of strings)
- date: meeting date in YYYY-MM-DD format (string)
- start_time: meeting start time in HH:MM format 24-hour (string)
- end_time: meeting end time in HH:MM format 24-hour (string, calculate from duration if needed)
- duration_minutes: meeting duration in minutes (number)
- location: physical location or "Virtual" (string)
- description: detailed description of meeting purpose (string)
- priority: low, medium, or high (string)

If any information is missing or unclear, use reasonable defaults:
- Duration: 60 minutes
- Location: "Virtual"
- Priority: "medium"
- If date is relative (tomorrow, next week), calculate the actual date
- If time is not specified, suggest 10:00 AM

Return ONLY valid JSON, no additional text."""

        response = gemini_model.generate_content(extraction_prompt)
        response_text = response.text.strip()
        
        # Clean JSON response
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        response_text = response_text.strip()
        
        meeting_details = json.loads(response_text)
        
        # Generate unique meeting ID
        meeting_id = str(uuid.uuid4())
        meeting_details['meeting_id'] = meeting_id
        meeting_details['created_at'] = datetime.now().isoformat()
        meeting_details['status'] = 'scheduled'
        
        # Check for conflicts
        meeting_datetime = f"{meeting_details['date']} {meeting_details['start_time']}"
        conflicts = await check_meeting_conflicts(
            meeting_details['date'],
            meeting_details['start_time'],
            meeting_details['end_time']
        )
        
        if conflicts['has_conflicts']:
            # Suggest alternative times
            suggestion_prompt = f"""Suggest 3 alternative meeting times for tomorrow and day after, avoiding these busy times:
Conflicts: {json.dumps(conflicts['conflicting_meetings'])}
Original request: {meeting_details['date']} at {meeting_details['start_time']}
Duration: {meeting_details['duration_minutes']} minutes

Return JSON array of 3 alternative time slots in format:
[{{"date": "YYYY-MM-DD", "start_time": "HH:MM", "end_time": "HH:MM", "reason": "why this time works"}}]

Return ONLY valid JSON array."""

            suggestion_response = gemini_model.generate_content(suggestion_prompt)
            suggestion_text = suggestion_response.text.strip()
            
            if suggestion_text.startswith("```json"):
                suggestion_text = suggestion_text[7:]
            if suggestion_text.endswith("```"):
                suggestion_text = suggestion_text[:-3]
            
            alternative_times = json.loads(suggestion_text.strip())
            
            return {
                "success": False,
                "conflict": True,
                "message": "Meeting time conflicts with existing meetings",
                "conflicting_meetings": conflicts['conflicting_meetings'],
                "suggested_alternatives": alternative_times,
                "extracted_details": meeting_details
            }
        
        # No conflicts - schedule the meeting
        # Generate embedding for semantic search
        meeting_text = f"{meeting_details['title']} {meeting_details['description']} {' '.join(meeting_details['participants'])} {meeting_details['date']}"
        meeting_embedding = generate_embedding(meeting_text)
        
        if meeting_embedding:
            # Store in ChromaDB
            meetings_collection.add(
                embeddings=[meeting_embedding],
                documents=[json.dumps(meeting_details)],
                metadatas=[{
                    "meeting_id": meeting_id,
                    "title": meeting_details['title'],
                    "date": meeting_details['date'],
                    "start_time": meeting_details['start_time'],
                    "participants": ", ".join(meeting_details['participants'][:3]),
                    "status": "scheduled"
                }],
                ids=[meeting_id]
            )
        
        return {
            "success": True,
            "message": "Meeting scheduled successfully",
            "meeting": meeting_details
        }
        
    except json.JSONDecodeError as e:
        logger.error(f"JSON parsing error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to parse meeting details: {str(e)}")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error scheduling meeting: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


async def check_meeting_conflicts(date: str, start_time: str, end_time: str) -> Dict[str, Any]:
    """Helper function to check for meeting conflicts"""
    try:
        if not meetings_collection:
            return {"has_conflicts": False, "conflicting_meetings": []}
        
        # Query all meetings for the same date
        all_meetings = meetings_collection.get(
            where={"date": date, "status": "scheduled"}
        )
        
        conflicting_meetings = []
        
        if all_meetings and all_meetings['ids']:
            for i, doc in enumerate(all_meetings['documents']):
                meeting = json.loads(doc)
                
                # Check time overlap
                existing_start = meeting['start_time']
                existing_end = meeting['end_time']
                
                # Convert to minutes for easier comparison
                def time_to_minutes(time_str):
                    h, m = map(int, time_str.split(':'))
                    return h * 60 + m
                
                new_start = time_to_minutes(start_time)
                new_end = time_to_minutes(end_time)
                exist_start = time_to_minutes(existing_start)
                exist_end = time_to_minutes(existing_end)
                
                # Check overlap: (start1 < end2) and (start2 < end1)
                if (new_start < exist_end) and (exist_start < new_end):
                    conflicting_meetings.append({
                        "meeting_id": meeting['meeting_id'],
                        "title": meeting['title'],
                        "time": f"{existing_start} - {existing_end}",
                        "participants": meeting['participants']
                    })
        
        return {
            "has_conflicts": len(conflicting_meetings) > 0,
            "conflicting_meetings": conflicting_meetings
        }
        
    except Exception as e:
        logger.error(f"Error checking conflicts: {str(e)}")
        return {"has_conflicts": False, "conflicting_meetings": []}


@app.get("/api/meeting-scheduler/meetings")
async def get_meetings(
    date: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    status: Optional[str] = None
):
    """
    Get scheduled meetings
    Supports filtering by date, date range, or status
    """
    try:
        if not meetings_collection:
            return {"success": True, "meetings": []}
        
        # Build query filter
        where_filter = {}
        if date:
            where_filter["date"] = date
        if status:
            where_filter["status"] = status
        
        # Get meetings
        if where_filter:
            results = meetings_collection.get(where=where_filter)
        else:
            results = meetings_collection.get()
        
        meetings = []
        if results and results['ids']:
            for i, doc in enumerate(results['documents']):
                meeting = json.loads(doc)
                
                # Filter by date range if specified
                if start_date and end_date:
                    if meeting['date'] < start_date or meeting['date'] > end_date:
                        continue
                
                meetings.append(meeting)
        
        # Sort by date and time
        meetings.sort(key=lambda x: f"{x['date']} {x['start_time']}")
        
        return {
            "success": True,
            "meetings": meetings,
            "count": len(meetings)
        }
        
    except Exception as e:
        logger.error(f"Error getting meetings: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.put("/api/meeting-scheduler/meeting/{meeting_id}")
async def update_meeting(meeting_id: str, data: Dict[str, Any] = Body(...)):
    """
    Update an existing meeting
    Can modify date, time, participants, or other details
    """
    try:
        if not meetings_collection:
            raise HTTPException(status_code=503, detail="Meeting scheduler not initialized")
        
        # Get existing meeting
        existing = meetings_collection.get(ids=[meeting_id])
        
        if not existing or not existing['ids']:
            raise HTTPException(status_code=404, detail="Meeting not found")
        
        current_meeting = json.loads(existing['documents'][0])
        
        # Update fields
        updates = data.get("updates", {})
        for key, value in updates.items():
            if key in current_meeting:
                current_meeting[key] = value
        
        current_meeting['updated_at'] = datetime.now().isoformat()
        
        # Check for conflicts if time changed
        if 'date' in updates or 'start_time' in updates or 'end_time' in updates:
            conflicts = await check_meeting_conflicts(
                current_meeting['date'],
                current_meeting['start_time'],
                current_meeting['end_time'],
            )
            
            # Remove current meeting from conflict check
            conflicts['conflicting_meetings'] = [
                m for m in conflicts['conflicting_meetings'] 
                if m['meeting_id'] != meeting_id
            ]
            conflicts['has_conflicts'] = len(conflicts['conflicting_meetings']) > 0
            
            if conflicts['has_conflicts']:
                return {
                    "success": False,
                    "conflict": True,
                    "message": "Updated time conflicts with existing meetings",
                    "conflicting_meetings": conflicts['conflicting_meetings']
                }
        
        # Update in ChromaDB
        meeting_text = f"{current_meeting['title']} {current_meeting['description']} {' '.join(current_meeting['participants'])}"
        meeting_embedding = generate_embedding(meeting_text)
        
        if meeting_embedding:
            meetings_collection.update(
                ids=[meeting_id],
                embeddings=[meeting_embedding],
                documents=[json.dumps(current_meeting)],
                metadatas=[{
                    "meeting_id": meeting_id,
                    "title": current_meeting['title'],
                    "date": current_meeting['date'],
                    "start_time": current_meeting['start_time'],
                    "participants": ", ".join(current_meeting['participants'][:3]),
                    "status": current_meeting['status']
                }]
            )
        
        return {
            "success": True,
            "message": "Meeting updated successfully",
            "meeting": current_meeting
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating meeting: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/meeting-scheduler/meeting/{meeting_id}")
async def cancel_meeting(meeting_id: str):
    """
    Cancel a meeting (soft delete - marks as cancelled)
    """
    try:
        if not meetings_collection:
            raise HTTPException(status_code=503, detail="Meeting scheduler not initialized")
        
        # Get meeting
        existing = meetings_collection.get(ids=[meeting_id])
        
        if not existing or not existing['ids']:
            raise HTTPException(status_code=404, detail="Meeting not found")
        
        meeting = json.loads(existing['documents'][0])
        meeting['status'] = 'cancelled'
        meeting['cancelled_at'] = datetime.now().isoformat()
        
        # Update status
        meetings_collection.update(
            ids=[meeting_id],
            documents=[json.dumps(meeting)],
            metadatas=[{
                "meeting_id": meeting_id,
                "title": meeting['title'],
                "date": meeting['date'],
                "start_time": meeting['start_time'],
                "participants": ", ".join(meeting['participants'][:3]),
                "status": "cancelled"
            }]
        )
        
        return {
            "success": True,
            "message": "Meeting cancelled successfully",
            "meeting": meeting
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error cancelling meeting: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/meeting-scheduler/summary")
async def get_schedule_summary(data: Dict[str, Any] = Body(...)):
    """
    Get daily or weekly schedule summary
    Returns formatted summary of meetings
    """
    try:
        period = data.get("period", "today")  # today, tomorrow, week, month
        
        if not meetings_collection:
            return {"success": True, "summary": "No meetings scheduled", "meetings": []}
        
        # Calculate date range
        today = datetime.now()
        
        if period == "today":
            start_date = today.strftime("%Y-%m-%d")
            end_date = start_date
        elif period == "tomorrow":
            tomorrow = datetime.now().replace(day=today.day + 1)
            start_date = tomorrow.strftime("%Y-%m-%d")
            end_date = start_date
        elif period == "week":
            start_date = today.strftime("%Y-%m-%d")
            week_end = datetime.now().replace(day=today.day + 7)
            end_date = week_end.strftime("%Y-%m-%d")
        else:
            start_date = today.strftime("%Y-%m-%d")
            month_end = datetime.now().replace(day=today.day + 30)
            end_date = month_end.strftime("%Y-%m-%d")
        
        # Get meetings in range
        response = await get_meetings(start_date=start_date, end_date=end_date, status="scheduled")
        meetings = response.get("meetings", [])
        
        if not meetings:
            return {
                "success": True,
                "summary": f"No meetings scheduled for {period}",
                "meetings": []
            }
        
        # Generate AI summary
        summary_prompt = f"""Generate a concise schedule summary for these meetings:

Period: {period}
Date range: {start_date} to {end_date}

Meetings:
{json.dumps(meetings, indent=2)}

Create a friendly, professional summary that includes:
1. Total number of meetings
2. Time blocked (total hours)
3. Key meetings with times
4. Any back-to-back meetings
5. Busiest day

Keep it under 150 words."""

        summary_response = gemini_model.generate_content(summary_prompt)
        summary_text = summary_response.text.strip()
        
        return {
            "success": True,
            "summary": summary_text,
            "meetings": meetings,
            "count": len(meetings),
            "period": period,
            "date_range": f"{start_date} to {end_date}"
        }
        
    except Exception as e:
        logger.error(f"Error generating summary: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/meeting-scheduler/search")
async def search_meetings(data: Dict[str, Any] = Body(...)):
    """
    Semantic search for meetings
    Find meetings by natural language query
    """
    try:
        query = data.get("query", "")
        n_results = data.get("n_results", 10)
        
        if not query:
            raise HTTPException(status_code=400, detail="Query is required")
        
        if not meetings_collection:
            return {"success": True, "results": []}
        
        # Generate query embedding
        query_embedding = generate_embedding(query)
        if not query_embedding:
            raise HTTPException(status_code=500, detail="Failed to generate query embedding")
        
        # Search in ChromaDB
        results = meetings_collection.query(
            query_embeddings=[query_embedding],
            n_results=n_results,
            include=["documents", "metadatas", "distances"],
            where={"status": "scheduled"}
        )
        
        search_results = []
        if results and results['ids']:
            for i, meeting_id in enumerate(results['ids'][0]):
                meeting = json.loads(results['documents'][0][i])
                distance = results['distances'][0][i] if i < len(results['distances'][0]) else 1.0
                
                search_results.append({
                    **meeting,
                    "relevance": round(1 - distance, 3)
                })
        
        return {
            "success": True,
            "results": search_results,
            "count": len(search_results)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error searching meetings: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    
    logger.info(f"Starting simplified server on {host}:{port}")
    uvicorn.run(
        "main:app",
        host=host,
        port=port,
        reload=True
    )
