# 📅 AI Meeting Scheduler Agent - User Guide

## Overview
The **AI Meeting Scheduler Agent** is an intelligent assistant that schedules meetings using natural language. It extracts meeting details, detects conflicts, suggests alternative times, and stores meetings in a searchable database.

---

## 🚀 Features

### Core Capabilities
- ✅ **Natural Language Understanding** - Schedule meetings using plain English
- 🔍 **Smart Entity Extraction** - Automatically detects date, time, participants, duration, location
- ⚠️ **Conflict Detection** - Identifies scheduling conflicts with existing meetings
- 💡 **Alternative Time Suggestions** - AI suggests 3 best alternative time slots when conflicts occur
- 📊 **Schedule Summaries** - Get daily/weekly/monthly schedule overviews
- 🔎 **Semantic Search** - Find meetings using natural language queries
- ✏️ **Meeting Management** - Update or cancel existing meetings
- 🎨 **Priority Levels** - Mark meetings as low, medium, or high priority

---

## 🎯 How to Use

### 1. Access the Meeting Scheduler
1. Navigate to **Professional Plan** on the homepage
2. Click on **"Meeting Scheduler"** agent card
3. The scheduler opens in a full-screen dialog

### 2. Schedule a Meeting

#### Natural Language Input Examples:
```
"Schedule a team standup tomorrow at 10 AM with John and Sarah for 30 minutes"

"Book a client meeting next Monday at 2 PM with Mike, duration 1 hour, location Conference Room A"

"Set up a project review on December 5th at 3:30 PM with the dev team"

"Schedule dinner meeting with CEO tomorrow evening at 7 PM"
```

#### What the AI Extracts:
- **Title/Purpose**: Inferred from context (e.g., "team standup", "client meeting")
- **Participants**: Names or emails mentioned
- **Date**: Absolute (Dec 5) or relative (tomorrow, next Monday)
- **Start Time**: In 12-hour or 24-hour format
- **Duration**: Specified or defaults to 60 minutes
- **Location**: Physical address or "Virtual" (default)
- **Priority**: Low, medium (default), or high

### 3. Handle Conflicts

If your requested time conflicts with an existing meeting:

1. **Conflict Alert** appears showing:
   - Conflicting meetings with times and participants
   - 3 AI-suggested alternative times with reasons

2. **Your Options**:
   - Click an alternative time to accept it (auto-fills input)
   - Click "Try Different Time" to enter a new request
   - Click "Cancel" to close the dialog

### 4. View Schedule

#### Period Selector:
- **Today** - Show today's meetings
- **Tomorrow** - Show tomorrow's meetings
- **This Week** - Next 7 days
- **This Month** - Next 30 days

#### Schedule Summary:
AI generates a concise summary including:
- Total number of meetings
- Time blocked (total hours)
- Key meetings with times
- Back-to-back meeting warnings
- Busiest day of the period

### 5. Search Meetings

Use natural language to find meetings:
```
"meetings with John about project"
"all high priority meetings"
"client meetings this week"
```

Results show meetings ranked by relevance.

### 6. Edit/Cancel Meetings

Each meeting card has two buttons:
- **Edit (✏️)**: Modify title, date, time, or location
- **Cancel (🗑️)**: Mark meeting as cancelled

---

## 📡 API Endpoints

### 1. Schedule Meeting
```http
POST /api/meeting-scheduler/schedule
Content-Type: application/json

{
  "input": "Schedule a team standup tomorrow at 10 AM with John and Sarah for 30 minutes",
  "timezone": "America/New_York"
}
```

**Response (Success)**:
```json
{
  "success": true,
  "message": "Meeting scheduled successfully",
  "meeting": {
    "meeting_id": "uuid-here",
    "title": "Team Standup",
    "participants": ["John", "Sarah"],
    "date": "2025-12-01",
    "start_time": "10:00",
    "end_time": "10:30",
    "duration_minutes": 30,
    "location": "Virtual",
    "description": "Team standup meeting",
    "priority": "medium",
    "status": "scheduled",
    "created_at": "2025-11-30T12:00:00"
  }
}
```

**Response (Conflict)**:
```json
{
  "success": false,
  "conflict": true,
  "message": "Meeting time conflicts with existing meetings",
  "conflicting_meetings": [
    {
      "meeting_id": "uuid",
      "title": "Sprint Planning",
      "time": "09:30 - 11:00",
      "participants": ["John", "Mike"]
    }
  ],
  "suggested_alternatives": [
    {
      "date": "2025-12-01",
      "start_time": "14:00",
      "end_time": "14:30",
      "reason": "Open slot in the afternoon, all participants available"
    }
  ],
  "extracted_details": { /* Same as meeting object */ }
}
```

### 2. Get Meetings
```http
GET /api/meeting-scheduler/meetings?start_date=2025-12-01&end_date=2025-12-07&status=scheduled
```

**Response**:
```json
{
  "success": true,
  "meetings": [ /* Array of meeting objects */ ],
  "count": 5
}
```

### 3. Update Meeting
```http
PUT /api/meeting-scheduler/meeting/{meeting_id}
Content-Type: application/json

{
  "updates": {
    "title": "Updated Title",
    "date": "2025-12-02",
    "start_time": "15:00"
  }
}
```

### 4. Cancel Meeting
```http
DELETE /api/meeting-scheduler/meeting/{meeting_id}
```

### 5. Get Schedule Summary
```http
POST /api/meeting-scheduler/summary
Content-Type: application/json

{
  "period": "week"  // Options: today, tomorrow, week, month
}
```

**Response**:
```json
{
  "success": true,
  "summary": "You have 8 meetings scheduled this week totaling 7.5 hours...",
  "meetings": [ /* Array of meeting objects */ ],
  "count": 8,
  "period": "week",
  "date_range": "2025-12-01 to 2025-12-07"
}
```

### 6. Search Meetings
```http
POST /api/meeting-scheduler/search
Content-Type: application/json

{
  "query": "meetings with John about project",
  "n_results": 10
}
```

**Response**:
```json
{
  "success": true,
  "results": [
    {
      /* Meeting object */
      "relevance": 0.892  // Semantic similarity score (0-1)
    }
  ],
  "count": 3
}
```

---

## 🎨 UI Components

### Main Layout
- **Left Column** (1/3 width):
  - Natural language input box (Ctrl+Enter to submit)
  - Schedule summary with period selector
  - Search box for semantic meeting search

- **Right Column** (2/3 width):
  - List of scheduled meetings
  - Each meeting shows:
    - Title with priority badge (color-coded)
    - Date with calendar icon
    - Time range with duration
    - Participants
    - Location
    - Description
    - Edit and Cancel buttons

### Conflict Dialog
- Full-screen modal when conflict detected
- Shows conflicting meetings in red
- Shows suggested alternatives in green (click to accept)
- Options to cancel or try different time

### Edit Dialog
- Modal to modify meeting details
- Fields: Title, Date, Start Time, Location
- Re-checks conflicts when time changed

---

## 💡 Tips & Best Practices

### Effective Natural Language Input
✅ **Good Examples**:
- "Schedule 1-on-1 with Sarah tomorrow 3 PM for 45 minutes"
- "Book conference room for team meeting Friday 10 AM"
- "Set up client call next Tuesday 2:30 PM with John and Mike"

❌ **Less Effective**:
- "Meeting" (too vague)
- "Talk to John sometime" (no date/time)

### Conflict Prevention
- Check schedule summary before scheduling
- Use search to find existing meetings with participants
- AI will automatically detect conflicts and suggest alternatives

### Priority Usage
- **High**: C-level meetings, important deadlines
- **Medium**: Regular team meetings (default)
- **Low**: Optional meetings, informal chats

### Search Tips
- Use natural language: "meetings about budget review"
- Include participant names: "all meetings with Sarah"
- Mention topics: "project kickoff meetings"

---

## 🔧 Technical Details

### Backend Stack
- **Framework**: FastAPI (Python)
- **AI Model**: Google Gemini 2.5 Flash
- **Vector Database**: ChromaDB (in-memory)
- **Embeddings**: text-embedding-004 (768 dimensions)

### Data Storage
- **Collection**: `meetings` in ChromaDB
- **Embeddings**: Generated for title, description, participants, date
- **Metadata**: meeting_id, title, date, start_time, participants, status
- **Semantic Search**: Cosine similarity on embeddings

### Conflict Detection Algorithm
1. Query all meetings for the requested date
2. Convert times to minutes (e.g., 10:30 → 630 minutes)
3. Check overlap: `(start1 < end2) AND (start2 < end1)`
4. Return conflicting meetings

### AI Alternative Suggestions
- Prompts Gemini with conflict details
- Requests 3 alternative times with reasons
- Considers participant availability patterns
- Suggests times on different days if needed

---

## 🐛 Troubleshooting

### Issue: "Meeting scheduler not initialized"
**Solution**: Backend not started. Run:
```bash
cd backend
python main.py
```

### Issue: Meetings not appearing
**Solution**: 
- Check date range selector
- Try "This Week" or "This Month"
- Use search to find specific meetings

### Issue: AI extracts wrong date/time
**Solution**: Be more explicit:
```
Bad:  "Meeting tomorrow"
Good: "Meeting tomorrow December 1st at 2 PM"
```

### Issue: Conflict detection not working
**Solution**: 
- Ensure times overlap
- Check that meetings are on the same date
- Status must be "scheduled" (not cancelled)

---

## 📊 Example Workflow

### Scenario: Schedule Weekly Team Meeting

1. **Input**:
```
"Schedule weekly team standup every Monday at 9 AM with John, Sarah, and Mike for 30 minutes in Conference Room B"
```

2. **AI Extracts**:
- Title: "Weekly Team Standup"
- Participants: ["John", "Sarah", "Mike"]
- Date: Next Monday (calculated from current date)
- Start: 09:00
- End: 09:30
- Duration: 30 minutes
- Location: "Conference Room B"
- Priority: medium

3. **Conflict Check**:
- No conflicts found ✅

4. **Result**:
- Meeting scheduled
- Appears in "This Week" view
- Calendar icon shows date
- Priority badge shows medium

5. **Later Search**:
```
"standup meetings"
```
Returns the meeting with high relevance score.

---

## 🚀 Future Enhancements

### Planned Features
- [ ] Recurring meetings (daily, weekly, monthly)
- [ ] Email notifications/reminders
- [ ] Calendar integration (Google Calendar, Outlook)
- [ ] Participant availability checking (free/busy)
- [ ] Meeting notes and agendas
- [ ] Video conferencing link generation (Zoom, Teams)
- [ ] Automatic timezone conversion
- [ ] Meeting analytics dashboard

---

## 📝 Notes

- **Timezone**: Currently uses user's browser timezone
- **Storage**: In-memory ChromaDB (resets on backend restart)
- **AI Model**: Requires Gemini API key in `.env` file
- **CORS**: Enabled for localhost:8080 (frontend)

---

## 🆘 Support

For issues or questions:
1. Check backend logs: `backend/` terminal
2. Check browser console: F12 → Console tab
3. Verify API key is valid in `.env` file
4. Ensure both backend (port 8000) and frontend (port 8080) are running

---

## 📄 License

Part of Agent Link Studio - Professional Plan Agent Suite

**Version**: 1.0.0  
**Last Updated**: November 30, 2025
