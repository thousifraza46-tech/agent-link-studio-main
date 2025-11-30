# Web-Based Policy Agent

The Policy Agent now uses **website URLs** instead of PDF uploads to answer policy questions.

## Quick Start

### 1. Index a Website
```bash
curl -X POST http://localhost:8000/api/orchestrator/policy/index \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://yourcompany.com/policies",
    "max_pages": 10
  }'
```

### 2. Query Policy Information
```bash
curl -X POST http://localhost:8000/api/orchestrator/policy/query \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What is the remote work policy?",
    "url": "https://yourcompany.com/policies"
  }'
```

## Features

### Website Indexing
- Crawls multiple pages from a website
- Extracts clean text content
- Stores metadata (title, description, etc.)
- Indexes up to specified number of pages

### Intelligent Search
- Searches across all indexed content
- Finds relevant context around matches
- Uses AI to synthesize comprehensive answers
- Shows source URLs for each result

### Policy Analysis
- Deep analysis of policy content
- Extracts key points and rules
- Identifies compliance requirements
- Highlights potential gaps

## API Endpoints

### Index Website
```http
POST /api/orchestrator/policy/index
```

**Request:**
```json
{
  "url": "https://company.com/policies",
  "max_pages": 10
}
```

**Response:**
```json
{
  "success": true,
  "pages_indexed": 8,
  "total_words": 15000,
  "urls": [
    "https://company.com/policies",
    "https://company.com/policies/remote-work",
    "https://company.com/policies/leave"
  ],
  "message": "Successfully indexed 8 pages"
}
```

### Query Policy (Search Across All Indexed Sites)
```http
POST /api/orchestrator/policy/query
```

**Request:**
```json
{
  "query": "What is the vacation policy?"
}
```

**Response:**
```json
{
  "success": true,
  "query": "What is the vacation policy?",
  "results_count": 3,
  "results": [
    {
      "url": "https://company.com/policies/leave",
      "title": "Leave and Vacation Policy",
      "matches": [
        "...employees are entitled to 15 days of paid vacation...",
        "...vacation must be approved by manager..."
      ],
      "total_matches": 5
    }
  ],
  "ai_answer": "According to the company policy, employees are entitled to 15 days of paid vacation per year. Vacation requests must be submitted at least 2 weeks in advance and approved by the direct manager.",
  "message": "Found 3 results"
}
```

### Query Specific Website
```http
POST /api/orchestrator/policy/query
```

**Request:**
```json
{
  "url": "https://company.com/policies/remote-work",
  "query": "Can I work from home?"
}
```

**Response:**
```json
{
  "success": true,
  "url": "https://company.com/policies/remote-work",
  "query": "Can I work from home?",
  "metadata": {
    "title": "Remote Work Policy",
    "description": "Guidelines for working from home"
  },
  "word_count": 1500,
  "ai_answer": "Yes, according to the remote work policy, employees can work from home up to 3 days per week with manager approval. Full-time remote work requires VP approval.",
  "message": "Website content retrieved successfully"
}
```

### Analyze Policy
```http
POST /api/orchestrator/policy/analyze
```

**Request:**
```json
{
  "url": "https://company.com/policies",
  "analysis_type": "general"
}
```

**Response:**
```json
{
  "success": true,
  "url": "https://company.com/policies",
  "analysis_type": "general",
  "analysis": "Key Points:\n1. Remote work allowed up to 3 days/week\n2. 15 days paid vacation annually\n3. Sick leave requires medical certificate\n\nCompliance Requirements:\n- All employees must complete annual training\n- Confidentiality agreements required\n\nPotential Gaps:\n- No clear policy on hybrid meeting etiquette\n- Parental leave details need clarification",
  "message": "Policy analysis completed"
}
```

### Get Indexed URLs
```http
GET /api/orchestrator/policy/indexed
```

**Response:**
```json
{
  "total": 5,
  "urls": [
    {
      "url": "https://company.com/policies",
      "title": "Company Policies",
      "word_count": 2000,
      "indexed_at": "2025-11-30T10:00:00"
    }
  ]
}
```

## Frontend Integration

### React Example
```javascript
// Index company website
const indexWebsite = async (url) => {
  const response = await fetch('http://localhost:8000/api/orchestrator/policy/index', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url: url,
      max_pages: 10
    })
  });
  return await response.json();
};

// Ask policy question
const askPolicyQuestion = async (question) => {
  const response = await fetch('http://localhost:8000/api/orchestrator/policy/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: question
    })
  });
  return await response.json();
};

// Query specific page
const queryPage = async (url, question) => {
  const response = await fetch('http://localhost:8000/api/orchestrator/policy/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url: url,
      query: question
    })
  });
  return await response.json();
};

// Usage
await indexWebsite('https://company.com/policies');
const answer = await askPolicyQuestion('What is the vacation policy?');
console.log(answer.ai_answer);
```

### Python Example
```python
import requests

BASE_URL = "http://localhost:8000/api/orchestrator"

# Index website
def index_website(url, max_pages=10):
    response = requests.post(
        f"{BASE_URL}/policy/index",
        json={"url": url, "max_pages": max_pages}
    )
    return response.json()

# Ask question
def ask_policy_question(question):
    response = requests.post(
        f"{BASE_URL}/policy/query",
        json={"query": question}
    )
    return response.json()

# Query specific page
def query_specific_page(url, question):
    response = requests.post(
        f"{BASE_URL}/policy/query",
        json={"url": url, "query": question}
    )
    return response.json()

# Usage
index_website("https://company.com/policies")
result = ask_policy_question("What is the remote work policy?")
print(result['ai_answer'])
```

## How It Works

1. **Indexing Phase:**
   - User provides website URL
   - Agent crawls multiple pages
   - Extracts text content from HTML
   - Stores in memory for fast searching

2. **Query Phase:**
   - User asks a question
   - Agent searches indexed content
   - Finds relevant passages
   - Uses Gemini AI to synthesize answer

3. **AI Enhancement:**
   - Combines context from multiple pages
   - Generates coherent answer
   - Cites source URLs
   - Provides confidence scores

## Advantages Over PDF Upload

✅ **Always Up-to-Date**: Queries live website content  
✅ **Multi-Page Search**: Searches across entire policy section  
✅ **No File Management**: No need to store/manage PDFs  
✅ **Real-Time**: Gets latest policy updates  
✅ **Comprehensive**: Can index hundreds of pages  
✅ **Link Preservation**: Maintains references to original sources  

## Configuration

### Environment Variables
```bash
GEMINI_API_KEY=your_api_key_here
```

### Python Dependencies
```bash
pip install beautifulsoup4 requests lxml google-generativeai
```

## Migration from PDF Upload

**Old Way (PDF Upload):**
```javascript
// Upload PDF file
const formData = new FormData();
formData.append('file', pdfFile);
await fetch('/api/upload', { method: 'POST', body: formData });
```

**New Way (Website URL):**
```javascript
// Index website
await fetch('/api/orchestrator/policy/index', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ url: 'https://company.com/policies' })
});
```

## Best Practices

1. **Index Once, Query Many**: Index websites during setup, query as needed
2. **Specific Questions**: Ask specific questions for better AI answers
3. **Multiple Sources**: Index multiple policy pages for comprehensive coverage
4. **Regular Re-indexing**: Re-index periodically to get updated content
5. **URL Patterns**: Use policy section URLs, not entire website

## Troubleshooting

**Q: Website not indexing?**  
A: Check if URL is accessible, try with `https://` prefix

**Q: AI answer not accurate?**  
A: Ensure relevant pages are indexed, try more specific questions

**Q: Too many pages?**  
A: Reduce `max_pages` parameter, focus on specific policy sections

**Q: Search returning no results?**  
A: Verify website is indexed, check spelling in query
