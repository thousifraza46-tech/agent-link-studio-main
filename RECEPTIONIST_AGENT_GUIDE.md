# Receptionist AI Voice Agent - Complete Guide

## Overview
The new **Receptionist AI Voice Agent** replaces the old text-based ReceptionAgent with a powerful voice-enabled system that uses:
- **Real-time Speech-to-Text** (Web Speech API)
- **AI Processing** (Gemini 2.5 Flash)
- **Text-to-Speech** responses (Browser TTS)
- **ChromaDB Storage** for persistent call history
- **Automatic Entity Extraction** (name, phone, intent, etc.)

---

## System Architecture

### Backend API Endpoints (FastAPI)

#### 1. **POST /api/receptionist/voice-input**
**Purpose**: Process transcribed caller speech and generate AI response

**Request Body**:
```json
{
  "transcript": "Hello, my name is John Smith and I'd like to schedule an appointment",
  "call_id": "call_1234567890",
  "conversation_history": [
    {"role": "assistant", "content": "Hello! How may I help you?"},
    {"role": "user", "content": "I need an appointment"}
  ]
}
```

**Response**:
```json
{
  "success": true,
  "response": "Hello John! I'd be happy to help you schedule an appointment. Who would you like to meet with?",
  "extracted_info": {
    "caller_name": "John Smith",
    "intent": "appointment_booking",
    "message_summary": "Caller wants to schedule an appointment",
    "next_action": "collect_meeting_person"
  },
  "call_id": "call_1234567890"
}
```

**AI System Prompt**:
- Professional receptionist persona
- Extracts structured data from conversation
- Returns conversational response + JSON metadata
- Format: `[RESPONSE]` section + `[EXTRACTED_INFO]` JSON

---

#### 2. **POST /api/receptionist/store**
**Purpose**: Store complete call data in ChromaDB

**Request Body**:
```json
{
  "call_id": "call_1234567890",
  "transcript": "Caller: Hello, I need an appointment\nReceptionist: Hello! I'd be happy to help...",
  "extracted_entities": {
    "caller_name": "John Smith",
    "phone_number": "555-1234",
    "email": "john@example.com",
    "intent": "appointment_booking",
    "message_summary": "Appointment scheduling request"
  },
  "call_summary": "Call regarding appointment booking",
  "duration": 180
}
```

**What it does**:
1. Generates embedding for full transcript using `text-embedding-004`
2. Stores in `receptionist_calls_collection` with metadata
3. Stores extracted entities in `receptionist_entities_collection`
4. Both collections indexed for semantic search

---

#### 3. **GET /api/receptionist/history?limit=10**
**Purpose**: Retrieve recent call history

**Response**:
```json
{
  "success": true,
  "calls": [
    {
      "call_id": "call_1234567890",
      "timestamp": "2024-01-15T10:30:00",
      "duration": 180,
      "summary": "Appointment booking request",
      "intent": "appointment_booking",
      "caller_name": "John Smith",
      "phone_number": "555-1234"
    }
  ],
  "total": 1
}
```

---

#### 4. **POST /api/receptionist/search**
**Purpose**: Semantic search across call history

**Request Body**:
```json
{
  "query": "calls about appointments",
  "n_results": 5
}
```

**Response**:
```json
{
  "success": true,
  "results": [
    {
      "call_id": "call_1234567890",
      "timestamp": "2024-01-15T10:30:00",
      "summary": "Appointment booking request",
      "intent": "appointment_booking",
      "caller_name": "John Smith",
      "transcript": "Caller: Hello, I need an appointment...",
      "relevance": 0.892
    }
  ]
}
```

---

## Frontend Components

### ReceptionistAgent.tsx
**Location**: `src/pages/ReceptionistAgent.tsx`

**Features**:
- ✅ Voice call controls (Start/End call)
- ✅ Real-time microphone status (Listening/Speaking indicators)
- ✅ Live transcript window with timestamps
- ✅ Automatic speech recognition (continuous listening)
- ✅ AI response generation
- ✅ Text-to-speech playback
- ✅ Caller information panel (auto-extracted)
- ✅ Call history sidebar
- ✅ Call duration timer

**State Management**:
```typescript
- isCallActive: boolean           // Call in progress?
- isListening: boolean            // Mic active?
- isSpeaking: boolean             // AI speaking?
- transcript: Message[]           // Full conversation
- currentTranscript: string       // Interim speech (live)
- extractedInfo: ExtractedInfo    // Caller details
- callDuration: number            // Seconds elapsed
- callHistory: CallHistory[]      // Past calls
```

**Voice Flow**:
1. User clicks "Start Call"
2. AI speaks greeting via TTS
3. Speech recognition starts (continuous mode)
4. User speaks → interim transcript shows (gray)
5. Final transcript → sends to backend
6. Backend returns response + entities
7. AI speaks response via TTS
8. Repeat steps 4-7
9. User clicks "End Call" → saves to ChromaDB

---

## ChromaDB Collections

### 1. receptionist_calls
**Purpose**: Store full call transcripts

**Schema**:
```python
{
  "ids": ["call_1234567890"],
  "embeddings": [[0.123, 0.456, ...]],  # 768-dim vector
  "documents": ["Full transcript text"],
  "metadatas": [{
    "call_id": "call_1234567890",
    "timestamp": "2024-01-15T10:30:00",
    "duration": 180,
    "summary": "Appointment booking",
    "intent": "appointment_booking",
    "caller_name": "John Smith",
    "phone_number": "555-1234"
  }]
}
```

### 2. receptionist_entities
**Purpose**: Store extracted caller information

**Schema**:
```python
{
  "ids": ["call_1234567890_entities"],
  "embeddings": [[0.789, 0.012, ...]],
  "documents": ['{"caller_name": "John Smith", ...}'],
  "metadatas": [{
    "call_id": "call_1234567890",
    "timestamp": "2024-01-15T10:30:00",
    "caller_name": "John Smith",
    "phone_number": "555-1234",
    "email": "john@example.com",
    "intent": "appointment_booking"
  }]
}
```

---

## Entity Extraction

### Extracted Fields:
```typescript
interface ExtractedInfo {
  caller_name?: string;          // "John Smith"
  phone_number?: string;         // "555-1234"
  email?: string;                // "john@example.com"
  intent?: string;               // "appointment_booking" | "inquiry" | "complaint" | etc.
  message_summary?: string;      // "Caller wants to schedule appointment"
  important_details?: Record;    // Any additional context
  next_action?: string;          // "collect_contact_details" | "transfer_to_dept"
}
```

### Intent Types:
- `appointment_booking` - Scheduling meetings
- `inquiry` - General questions
- `complaint` - Issue reporting
- `information_request` - Seeking information
- `transfer_request` - Wants to speak to someone
- `message` - Leaving a message

---

## Usage in AgentsSuite

### Updated Integration
**File**: `src/pages/AgentsSuite.tsx`

**Changes**:
1. ❌ Removed old `import { ReceptionAgent } from '@/components/ReceptionAgent'`
2. ✅ Added new `import ReceptionistAgent from './ReceptionistAgent'`
3. ✅ Updated Dialog size for full-screen experience
4. ✅ Removed DialogHeader for immersive voice UI
5. ✅ Reception agent now available in **Professional Plan** only

**Dialog Configuration**:
```tsx
<Dialog open={!!selectedAgent} onOpenChange={() => setSelectedAgent(null)}>
  <DialogContent className={
    selectedAgent === "reception" 
      ? "max-w-[95vw] h-[95vh] p-0"  // Full screen for voice agent
      : "max-w-7xl h-[90vh]"
  }>
    {selectedAgent !== "reception" && <DialogHeader>...</DialogHeader>}
    <div className={selectedAgent === "reception" ? "h-full overflow-hidden" : "..."}>
      {selectedAgent === "reception" ? (
        <ReceptionistAgent />  // New voice agent
      ) : ...}
    </div>
  </DialogContent>
</Dialog>
```

---

## Browser Compatibility

### Web Speech API Support:
- ✅ **Chrome/Edge**: Full support (recommended)
- ✅ **Safari**: Full support (iOS/macOS)
- ⚠️ **Firefox**: Limited support
- ❌ **Opera/Others**: Not supported

### Requirements:
- HTTPS connection (mandatory for mic access)
- Microphone permissions granted
- Modern browser (Chrome 25+, Safari 14.1+)

---

## How to Test

### 1. Start Backend
```bash
cd backend
python -m uvicorn main:app --reload --port 8000
```

### 2. Start Frontend
```bash
# In workspace root
npm run dev
# OR
bun run dev
```

### 3. Access Receptionist Agent
1. Navigate to home page
2. Click "Intermediate" or "Professional" plan
3. Fill in company details
4. Click "Reception Agent" card
5. Click "Start Call"
6. Allow microphone access
7. Start speaking!

### Example Conversation:
```
AI: Hello! Thank you for calling. How may I help you today?

You: Hi, my name is John Smith and I need to schedule an appointment.

AI: Hello John! I'd be happy to help you schedule an appointment. Who would you like to meet with?

You: I'd like to meet with Dr. Sarah Johnson.

AI: Perfect! What is the purpose of your visit today?

You: It's for a consultation about project planning.

AI: Thank you for that information. Could you please share your contact number or email?

You: My email is john.smith@example.com

AI: Perfect! I have all your information. Let me notify Dr. Johnson. Please wait a moment.
```

### Check Extracted Information:
- Right sidebar shows all extracted details
- Name: "John Smith"
- Meeting With: "Dr. Sarah Johnson"
- Purpose: "Consultation about project planning"
- Email: "john.smith@example.com"
- Intent: "appointment_booking"

---

## Debugging

### Check Backend Logs:
```bash
# In terminal running uvicorn
# Look for:
[INFO] Receptionist processing: Hello, my name is...
[INFO] Receptionist AI response: Hello John! I'd be happy to...
[INFO] Storing call call_1234567890 in ChromaDB
[INFO] Successfully stored call call_1234567890
```

### Check Frontend Console:
```javascript
// Speech recognition events
console.log('Speech recognition started successfully');
console.log('Final transcript:', 'Hello my name is John');

// API responses
console.log('Receptionist AI response:', {...});
```

### Common Issues:

**1. Microphone not working**
- Check browser permissions
- Ensure HTTPS (not HTTP)
- Try Chrome/Edge

**2. No AI response**
- Check backend running on port 8000
- Verify Gemini API key in `.env`
- Check backend logs for errors

**3. ChromaDB errors**
- Ensure `pip install chromadb` completed
- Check ChromaDB initialized in `main.py` logs
- Verify collections created

---

## Performance Optimization

### Backend:
- ✅ Temperature 0.7 for conversational responses
- ✅ Max 400 tokens for quick responses
- ✅ Safety settings disabled for natural conversation
- ✅ Embeddings generated once per call
- ✅ In-memory ChromaDB for demo (no disk writes)

### Frontend:
- ✅ Continuous speech recognition (auto-restart)
- ✅ Interim results for live feedback
- ✅ Debounced API calls (only on final transcript)
- ✅ TTS blocks recognition while speaking
- ✅ Auto-scroll transcript to bottom

---

## Security Considerations

### API Security:
- CORS enabled for localhost development
- Production: Restrict origins in `main.py`
- API key stored in `.env` (never committed)

### Voice Privacy:
- Audio not stored (only transcripts)
- Embeddings one-way (can't reverse to audio)
- ChromaDB data in memory (cleared on restart)

### Browser Security:
- Microphone requires user permission
- HTTPS mandatory for production
- No audio streaming to third parties

---

## Future Enhancements

### Potential Features:
- [ ] Call recording (audio storage)
- [ ] Multi-language support
- [ ] Voice biometrics (caller identification)
- [ ] Sentiment analysis
- [ ] Live translation
- [ ] Integration with calendar API
- [ ] Email/SMS notifications
- [ ] Department routing
- [ ] Hold music/transfer
- [ ] Admin dashboard

---

## File Structure

```
agent-link-studio-main/
├── backend/
│   └── main.py                 # FastAPI app with 4 receptionist endpoints
├── src/
│   ├── pages/
│   │   ├── ReceptionistAgent.tsx    # Main voice UI (NEW)
│   │   └── AgentsSuite.tsx          # Updated integration
│   └── components/
│       └── ReceptionAgent.tsx       # OLD (can be deleted)
└── RECEPTIONIST_AGENT_GUIDE.md      # This file
```

---

## API Reference Summary

| Endpoint | Method | Purpose | ChromaDB |
|----------|--------|---------|----------|
| `/api/receptionist/voice-input` | POST | Process speech → AI response | Read |
| `/api/receptionist/store` | POST | Save call data | Write |
| `/api/receptionist/history` | GET | Get recent calls | Read |
| `/api/receptionist/search` | POST | Semantic search | Query |

---

## Conclusion

The new **Receptionist AI Voice Agent** provides a complete voice-enabled reception system with:
- ✅ Real-time voice conversation
- ✅ AI-powered entity extraction
- ✅ Persistent call history in ChromaDB
- ✅ Semantic search across calls
- ✅ Professional UI with live transcript
- ✅ Automatic caller information extraction

**The old ReceptionAgent component in `src/components/ReceptionAgent.tsx` can now be safely deleted.**

Enjoy your new voice receptionist! 🎙️✨
