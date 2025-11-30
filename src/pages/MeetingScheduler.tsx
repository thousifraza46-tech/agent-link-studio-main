import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Calendar, Clock, Users, MapPin, Send, Loader2, CheckCircle, AlertCircle, Edit2, Trash2, Search } from 'lucide-react';
import { toast } from 'sonner';

interface Meeting {
  meeting_id: string;
  title: string;
  participants: string[];
  date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  location: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  status: 'scheduled' | 'cancelled';
  created_at: string;
  updated_at?: string;
}

interface ConflictingMeeting {
  meeting_id: string;
  title: string;
  time: string;
  participants: string[];
}

interface AlternativeTime {
  date: string;
  start_time: string;
  end_time: string;
  reason: string;
}

const MeetingScheduler: React.FC = () => {
  const [userInput, setUserInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<'today' | 'tomorrow' | 'week' | 'month'>('today');
  const [scheduleSummary, setScheduleSummary] = useState('');
  const [showConflict, setShowConflict] = useState(false);
  const [conflictData, setConflictData] = useState<{
    conflicting_meetings: ConflictingMeeting[];
    suggested_alternatives: AlternativeTime[];
    extracted_details: Meeting;
  } | null>(null);
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadMeetings();
    loadScheduleSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPeriod]);

  const loadMeetings = async () => {
    try {
      const today = new Date();
      let startDate = today.toISOString().split('T')[0];
      let endDate = startDate;

      if (selectedPeriod === 'tomorrow') {
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        startDate = tomorrow.toISOString().split('T')[0];
        endDate = startDate;
      } else if (selectedPeriod === 'week') {
        const weekEnd = new Date(today);
        weekEnd.setDate(weekEnd.getDate() + 7);
        endDate = weekEnd.toISOString().split('T')[0];
      } else if (selectedPeriod === 'month') {
        const monthEnd = new Date(today);
        monthEnd.setDate(monthEnd.getDate() + 30);
        endDate = monthEnd.toISOString().split('T')[0];
      }

      const params = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
        status: 'scheduled'
      });

      const response = await fetch(`http://localhost:8000/api/meeting-scheduler/meetings?${params}`);
      const data = await response.json();

      if (data.success) {
        setMeetings(data.meetings || []);
      }
    } catch (error) {
      console.error('Error loading meetings:', error);
      toast.error('Failed to load meetings');
    }
  };

  const loadScheduleSummary = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/meeting-scheduler/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ period: selectedPeriod })
      });

      const data = await response.json();
      if (data.success) {
        setScheduleSummary(data.summary);
      }
    } catch (error) {
      console.error('Error loading summary:', error);
    }
  };

  const handleScheduleMeeting = async () => {
    if (!userInput.trim()) {
      toast.error('Please enter meeting details');
      return;
    }

    setIsProcessing(true);
    setShowConflict(false);

    try {
      const response = await fetch('http://localhost:8000/api/meeting-scheduler/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: userInput,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        })
      });

      const data = await response.json();

      if (data.conflict) {
        // Show conflict dialog
        setConflictData({
          conflicting_meetings: data.conflicting_meetings,
          suggested_alternatives: data.suggested_alternatives,
          extracted_details: data.extracted_details
        });
        setShowConflict(true);
        toast.warning('Meeting conflict detected');
      } else if (data.success) {
        toast.success('Meeting scheduled successfully!');
        setUserInput('');
        await loadMeetings();
        await loadScheduleSummary();
      } else {
        toast.error(data.message || 'Failed to schedule meeting');
      }
    } catch (error) {
      console.error('Error scheduling meeting:', error);
      toast.error('Failed to schedule meeting');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelMeeting = async (meetingId: string) => {
    try {
      const response = await fetch(`http://localhost:8000/api/meeting-scheduler/meeting/${meetingId}`, {
        method: 'DELETE'
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Meeting cancelled');
        await loadMeetings();
        await loadScheduleSummary();
      } else {
        toast.error('Failed to cancel meeting');
      }
    } catch (error) {
      console.error('Error cancelling meeting:', error);
      toast.error('Failed to cancel meeting');
    }
  };

  const handleUpdateMeeting = async (meetingId: string, updates: Partial<Meeting>) => {
    try {
      const response = await fetch(`http://localhost:8000/api/meeting-scheduler/meeting/${meetingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates })
      });

      const data = await response.json();

      if (data.conflict) {
        toast.warning('Updated time conflicts with existing meetings');
        setConflictData({
          conflicting_meetings: data.conflicting_meetings,
          suggested_alternatives: [],
          extracted_details: data.meeting
        });
        setShowConflict(true);
      } else if (data.success) {
        toast.success('Meeting updated successfully');
        setEditingMeeting(null);
        await loadMeetings();
        await loadScheduleSummary();
      } else {
        toast.error('Failed to update meeting');
      }
    } catch (error) {
      console.error('Error updating meeting:', error);
      toast.error('Failed to update meeting');
    }
  };

  const handleSearchMeetings = async () => {
    if (!searchQuery.trim()) {
      await loadMeetings();
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/meeting-scheduler/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery, n_results: 20 })
      });

      const data = await response.json();

      if (data.success) {
        setMeetings(data.results || []);
        toast.success(`Found ${data.count} meetings`);
      }
    } catch (error) {
      console.error('Error searching meetings:', error);
      toast.error('Failed to search meetings');
    }
  };

  const handleAcceptAlternative = async (alternative: AlternativeTime) => {
    if (!conflictData) return;

    const updates = {
      ...conflictData.extracted_details,
      date: alternative.date,
      start_time: alternative.start_time,
      end_time: alternative.end_time
    };

    setUserInput(`Schedule meeting "${updates.title}" with ${updates.participants.join(', ')} on ${alternative.date} at ${alternative.start_time}`);
    setShowConflict(false);
    setConflictData(null);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-gradient-to-br from-purple-50 via-white to-blue-50 p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-3 rounded-xl shadow-lg">
            <Calendar className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
              AI Meeting Scheduler
            </h1>
            <p className="text-sm text-gray-600">Schedule meetings using natural language</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-hidden">
        {/* Left Column - Input & Summary */}
        <div className="lg:col-span-1 space-y-4 overflow-y-auto">
          {/* Natural Language Input */}
          <Card className="p-4 shadow-lg border-purple-100">
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <Send className="w-5 h-5 text-purple-600" />
              Schedule Meeting
            </h3>
            
            <Textarea
              placeholder="E.g., 'Schedule a team standup tomorrow at 10 AM with John, Sarah, and Mike for 30 minutes'"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.ctrlKey) {
                  handleScheduleMeeting();
                }
              }}
              className="min-h-[120px] mb-3 text-sm"
            />

            <Button
              onClick={handleScheduleMeeting}
              disabled={isProcessing || !userInput.trim()}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Schedule Meeting
                </>
              )}
            </Button>

            <p className="text-xs text-gray-500 mt-2">
              Tip: Press Ctrl+Enter to submit
            </p>
          </Card>

          {/* Schedule Summary */}
          <Card className="p-4 shadow-lg border-blue-100">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                Schedule Summary
              </h3>
              
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value as 'today' | 'tomorrow' | 'week' | 'month')}
                className="text-sm border rounded-lg px-2 py-1 bg-white"
              >
                <option value="today">Today</option>
                <option value="tomorrow">Tomorrow</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-3">
              {scheduleSummary ? (
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{scheduleSummary}</p>
              ) : (
                <p className="text-sm text-gray-500 italic">Loading summary...</p>
              )}
            </div>
          </Card>

          {/* Search */}
          <Card className="p-4 shadow-lg border-green-100">
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <Search className="w-5 h-5 text-green-600" />
              Search Meetings
            </h3>
            
            <div className="flex gap-2">
              <Input
                placeholder="E.g., 'meetings with John about project'"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearchMeetings();
                  }
                }}
                className="text-sm"
              />
              <Button
                onClick={handleSearchMeetings}
                size="sm"
                variant="outline"
                className="shrink-0"
              >
                <Search className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        </div>

        {/* Right Column - Meeting List */}
        <div className="lg:col-span-2 overflow-y-auto">
          <Card className="p-4 shadow-lg h-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Calendar className="w-5 h-5 text-purple-600" />
                Scheduled Meetings ({meetings.length})
              </h3>
              
              <Button
                onClick={loadMeetings}
                size="sm"
                variant="outline"
              >
                Refresh
              </Button>
            </div>

            {meetings.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                <Calendar className="w-16 h-16 mb-3 opacity-50" />
                <p className="text-lg font-medium">No meetings scheduled</p>
                <p className="text-sm">Use natural language to schedule your first meeting</p>
              </div>
            ) : (
              <div className="space-y-3">
                {meetings.map((meeting) => (
                  <Card
                    key={meeting.meeting_id}
                    className={`p-4 border-l-4 ${
                      meeting.priority === 'high' ? 'border-l-red-500' :
                      meeting.priority === 'medium' ? 'border-l-yellow-500' :
                      'border-l-green-500'
                    } hover:shadow-md transition-shadow`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold text-lg">{meeting.title}</h4>
                          <span className={`text-xs px-2 py-1 rounded-full border ${getPriorityColor(meeting.priority)}`}>
                            {meeting.priority}
                          </span>
                        </div>

                        <div className="space-y-1 text-sm text-gray-600">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            <span>{formatDate(meeting.date)}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            <span>{meeting.start_time} - {meeting.end_time} ({meeting.duration_minutes} min)</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4" />
                            <span>{meeting.participants.join(', ')}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4" />
                            <span>{meeting.location}</span>
                          </div>

                          {meeting.description && (
                            <p className="text-gray-700 mt-2 pl-6">{meeting.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2 ml-4">
                        <Button
                          onClick={() => setEditingMeeting(meeting)}
                          size="sm"
                          variant="outline"
                          className="text-blue-600 hover:text-blue-700"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          onClick={() => handleCancelMeeting(meeting.meeting_id)}
                          size="sm"
                          variant="outline"
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Conflict Dialog */}
      {showConflict && conflictData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6">
            <div className="flex items-start gap-3 mb-4">
              <AlertCircle className="w-6 h-6 text-yellow-600 shrink-0" />
              <div>
                <h3 className="text-xl font-bold text-yellow-900">Meeting Conflict Detected</h3>
                <p className="text-sm text-gray-600">The requested time conflicts with existing meetings</p>
              </div>
            </div>

            {/* Conflicting Meetings */}
            <div className="mb-6">
              <h4 className="font-semibold mb-2 text-red-900">Conflicting Meetings:</h4>
              <div className="space-y-2">
                {conflictData.conflicting_meetings.map((conflict, idx) => (
                  <div key={idx} className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <p className="font-medium text-red-900">{conflict.title}</p>
                    <p className="text-sm text-red-700">{conflict.time}</p>
                    <p className="text-xs text-red-600">With: {conflict.participants.join(', ')}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Alternative Times */}
            {conflictData.suggested_alternatives.length > 0 && (
              <div className="mb-6">
                <h4 className="font-semibold mb-2 text-green-900">Suggested Alternative Times:</h4>
                <div className="space-y-2">
                  {conflictData.suggested_alternatives.map((alt, idx) => (
                    <div
                      key={idx}
                      className="bg-green-50 border border-green-200 rounded-lg p-3 hover:bg-green-100 cursor-pointer transition-colors"
                      onClick={() => handleAcceptAlternative(alt)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-green-900">
                            {formatDate(alt.date)} at {alt.start_time} - {alt.end_time}
                          </p>
                          <p className="text-sm text-green-700">{alt.reason}</p>
                        </div>
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <Button
                onClick={() => {
                  setShowConflict(false);
                  setConflictData(null);
                }}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setShowConflict(false);
                  setConflictData(null);
                  setUserInput('');
                }}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                Try Different Time
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Edit Meeting Dialog */}
      {editingMeeting && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="max-w-lg w-full p-6">
            <h3 className="text-xl font-bold mb-4">Edit Meeting</h3>
            
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium block mb-1">Title</label>
                <Input
                  value={editingMeeting.title}
                  onChange={(e) => setEditingMeeting({ ...editingMeeting, title: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium block mb-1">Date</label>
                  <Input
                    type="date"
                    value={editingMeeting.date}
                    onChange={(e) => setEditingMeeting({ ...editingMeeting, date: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Start Time</label>
                  <Input
                    type="time"
                    value={editingMeeting.start_time}
                    onChange={(e) => setEditingMeeting({ ...editingMeeting, start_time: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium block mb-1">Location</label>
                <Input
                  value={editingMeeting.location}
                  onChange={(e) => setEditingMeeting({ ...editingMeeting, location: e.target.value })}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                onClick={() => setEditingMeeting(null)}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  const updates = {
                    title: editingMeeting.title,
                    date: editingMeeting.date,
                    start_time: editingMeeting.start_time,
                    location: editingMeeting.location
                  };
                  handleUpdateMeeting(editingMeeting.meeting_id, updates);
                }}
                className="flex-1 bg-purple-600 hover:bg-purple-700"
              >
                Save Changes
              </Button>
            </div>
          </Card>
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  );
};

export default MeetingScheduler;
