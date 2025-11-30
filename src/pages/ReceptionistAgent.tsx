import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Mic, MicOff, Phone, PhoneOff, Play, Pause } from 'lucide-react';
import { toast } from 'sonner';

// Web Speech API TypeScript definitions
interface SpeechRecognitionResultItem {
  transcript: string;
  confidence: number;
  isFinal: boolean;
}

interface SpeechRecognitionResult {
  [index: number]: SpeechRecognitionResultItem;
  isFinal: boolean;
  length: number;
}

interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult;
  length: number;
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message: string;
}

interface SpeechRecognitionAPI {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    webkitSpeechRecognition: new () => SpeechRecognitionAPI;
    SpeechRecognition: new () => SpeechRecognitionAPI;
  }
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ExtractedInfo {
  caller_name?: string;
  phone_number?: string;
  email?: string;
  intent?: string;
  message_summary?: string;
  important_details?: Record<string, string | number | boolean>;
  next_action?: string;
}

interface CallHistory {
  call_id: string;
  timestamp: string;
  duration: number;
  summary: string;
  intent: string;
  caller_name: string;
  phone_number: string;
}

const ReceptionistAgent: React.FC = () => {
  const [isCallActive, setIsCallActive] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState<Message[]>([]);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [extractedInfo, setExtractedInfo] = useState<ExtractedInfo>({});
  const [callStartTime, setCallStartTime] = useState<Date | null>(null);
  const [callDuration, setCallDuration] = useState(0);
  const [callHistory, setCallHistory] = useState<CallHistory[]>([]);
  const [callId, setCallId] = useState<string>('');
  
  const recognitionRef = useRef<SpeechRecognitionAPI | null>(null);
  const synthesisRef = useRef<SpeechSynthesis | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize speech synthesis
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthesisRef.current = window.speechSynthesis;
    }
    
    // Load call history
    loadCallHistory();
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (synthesisRef.current) {
        synthesisRef.current.cancel();
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript, currentTranscript]);

  // Timer for call duration
  useEffect(() => {
    if (isCallActive && callStartTime) {
      timerRef.current = setInterval(() => {
        setCallDuration(Math.floor((Date.now() - callStartTime.getTime()) / 1000));
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isCallActive, callStartTime]);

  const loadCallHistory = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/receptionist/history?limit=10');
      const data = await response.json();
      if (data.success) {
        setCallHistory(data.calls || []);
      }
    } catch (error) {
      console.error('Error loading call history:', error);
    }
  };

  const initializeSpeechRecognition = () => {
    // Check browser support
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      console.error('❌ Speech recognition not supported in this browser');
      toast.error('Speech recognition not supported in this browser');
      return null;
    }

    console.log('✅ Speech recognition is supported');
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.error('❌ Could not create SpeechRecognition constructor');
      return null;
    }
    
    const recognition = new SpeechRecognition();
    console.log('✅ SpeechRecognition object created:', recognition);
    
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log('🎤 Listening...');
      console.log('🔥 STT STARTED - Recognition active');
      setIsListening(true);
    };

    recognition.onresult = async (event: SpeechRecognitionEvent) => {
      console.log('🔥 RESULT EVENT FIRED');
      console.log('Event details:', event);
      
      const resultIndex = event.results.length - 1;
      const transcript = event.results[resultIndex][0].transcript;
      
      console.log('User said:', transcript);
      console.log('Is final?', event.results[resultIndex].isFinal);

      // Show interim results
      if (!event.results[resultIndex].isFinal) {
        setCurrentTranscript(transcript);
      } else {
        // Final result - process it
        setCurrentTranscript('');
        
        console.log('Final transcript:', transcript);
        
        // Add user message to transcript
        const userMessage: Message = {
          role: 'user',
          content: transcript,
          timestamp: new Date()
        };
        setTranscript(prev => [...prev, userMessage]);

        // Process with AI
        await processVoiceInput(transcript);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('STT Error:', event.error);
      if (event.error === 'no-speech') {
        // Auto-restart after no speech detected
        console.log('No speech detected, will auto-restart');
      } else if (event.error === 'not-allowed') {
        toast.error('Microphone access denied. Please allow microphone permissions in your browser settings.');
        setIsCallActive(false);
        setIsListening(false);
      } else if (event.error === 'network') {
        toast.error('Network error. Speech recognition requires internet connection.');
      } else if (event.error === 'audio-capture') {
        toast.error('No microphone detected. Please connect a microphone and try again.');
        setIsCallActive(false);
        setIsListening(false);
      } else if (event.error !== 'aborted') {
        toast.error(`Recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      console.log('⛔ Stopped → Restarting');
      console.log('Call active?', isCallActive);
      console.log('Recognition ref exists?', !!recognitionRef.current);
      setIsListening(false);
      
      // Auto-restart if call is still active
      if (isCallActive && recognitionRef.current) {
        console.log('🔄 Auto-restart triggered');
        setTimeout(() => {
          if (isCallActive && recognitionRef.current) {
            try {
              recognitionRef.current.start();
              console.log('✅ Recognition auto-restarted');
            } catch (error) {
              console.log('❌ Could not restart recognition:', error);
            }
          }
        }, 100);
      } else {
        console.log('❌ Not restarting - call inactive or no recognition ref');
      }
    };

    return recognition;
  };

  const processVoiceInput = async (text: string) => {
    try {
      const response = await fetch('http://localhost:8000/api/receptionist/voice-input', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: text,
          call_id: callId,
          conversation_history: transcript
        })
      });

      const data = await response.json();
      
      if (data.success && data.response) {
        // Add assistant message
        const assistantMessage: Message = {
          role: 'assistant',
          content: data.response,
          timestamp: new Date()
        };
        setTranscript(prev => [...prev, assistantMessage]);

        // Update extracted info
        if (data.extracted_info) {
          setExtractedInfo(prev => ({
            ...prev,
            ...data.extracted_info
          }));
        }

        // Speak the response
        await speakText(data.response);
      }
    } catch (error) {
      console.error('Error processing voice input:', error);
      toast.error('Failed to process voice input');
    }
  };

  const speakText = async (text: string): Promise<void> => {
    return new Promise((resolve) => {
      if (!synthesisRef.current) {
        resolve();
        return;
      }

      // Stop recognition while speaking
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      utterance.lang = 'en-US';

      // Try to use a female voice
      const voices = synthesisRef.current.getVoices();
      const femaleVoice = voices.find(voice => 
        voice.name.includes('Female') || 
        voice.name.includes('Samantha') ||
        voice.name.includes('Victoria') ||
        voice.name.includes('Google UK English Female')
      );
      if (femaleVoice) {
        utterance.voice = femaleVoice;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        resolve();
      };

      utterance.onerror = (error) => {
        console.error('Speech synthesis error:', error);
        setIsSpeaking(false);
        resolve();
      };

      synthesisRef.current.speak(utterance);
    });
  };

  const startCall = async () => {
    // Check if speech recognition is available
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.error('Speech recognition not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    // Check microphone access
    console.log('🎤 Checking microphone access...');
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log('✅ 🎤 Mic working');
    } catch (error) {
      console.log('❌ 🎤 Mic NOT working:', error);
      toast.error('Microphone access denied or not available. Please check your browser permissions.');
      return;
    }

    const newCallId = `call_${Date.now()}`;
    setCallId(newCallId);
    setCallStartTime(new Date());
    setIsCallActive(true);
    setTranscript([]);
    setExtractedInfo({});
    setCallDuration(0);

    // Initial greeting
    const greeting = "Hello! Thank you for calling. How may I help you today?";
    const greetingMessage: Message = {
      role: 'assistant',
      content: greeting,
      timestamp: new Date()
    };
    setTranscript([greetingMessage]);
    
    await speakText(greeting);

    // Initialize and start speech recognition after greeting
    console.log('🔧 Initializing speech recognition...');
    const recognition = initializeSpeechRecognition();
    if (recognition) {
      recognitionRef.current = recognition;
      console.log('✅ Recognition initialized, starting in 500ms...');
      setTimeout(() => {
        if (recognitionRef.current && isCallActive) {
          try {
            console.log('▶️ Starting recognition.start()...');
            recognitionRef.current.start();
            console.log('✅ Speech recognition started successfully');
            toast.success('Call started - Listening for your voice');
          } catch (error) {
            console.error('❌ Failed to start recognition:', error);
            toast.error('Failed to start voice recognition. Please check your microphone permissions.');
          }
        }
      }, 500);
    } else {
      console.error('❌ Could not initialize speech recognition');
      toast.error('Could not initialize speech recognition');
      setIsCallActive(false);
    }
  };

  const endCall = async () => {
    // Stop recognition and synthesis
    setIsCallActive(false);
    setIsListening(false);
    
    if (recognitionRef.current) {
      console.log('🛑 Listening stopped');
      recognitionRef.current.onend = null; // Prevent auto-restart
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    if (synthesisRef.current) {
      synthesisRef.current.cancel();
    }

    setIsSpeaking(false);

    // Store call data
    if (transcript.length > 0) {
      try {
        const fullTranscript = transcript
          .map(msg => `${msg.role === 'user' ? 'Caller' : 'Receptionist'}: ${msg.content}`)
          .join('\n');

        const callSummary = extractedInfo.message_summary || 
          `Call regarding ${extractedInfo.intent || 'general inquiry'}`;

        await fetch('http://localhost:8000/api/receptionist/store', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            call_id: callId,
            transcript: fullTranscript,
            extracted_entities: extractedInfo,
            call_summary: callSummary,
            duration: callDuration
          })
        });

        toast.success('Call ended and saved');
        
        // Reload history
        await loadCallHistory();
      } catch (error) {
        console.error('Error storing call:', error);
        toast.error('Call ended but failed to save');
      }
    } else {
      toast.info('Call ended');
    }

    setCurrentTranscript('');
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  return (
    <div className="h-full bg-gradient-to-br from-purple-50 to-blue-50 overflow-auto">
      <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8 space-y-4">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            Receptionist AI Voice Agent
          </h1>
          <p className="text-sm md:text-base text-gray-600">
            Voice-enabled AI receptionist with real-time transcription
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* Main Call Interface */}
          <div className="lg:col-span-2 space-y-4">
            {/* Call Controls */}
            <Card className="p-4 md:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`w-4 h-4 rounded-full ${isCallActive ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`} />
                  <div>
                    <p className="font-medium text-gray-900">
                      {isCallActive ? 'Call In Progress' : 'Ready to Start'}
                    </p>
                    {isCallActive && (
                      <p className="text-sm text-gray-500">
                        Duration: {formatDuration(callDuration)}
                      </p>
                    )}
                  </div>
                </div>

                {!isCallActive ? (
                  <Button
                    onClick={startCall}
                    size="lg"
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Phone className="w-5 h-5 mr-2" />
                    Start Call
                  </Button>
                ) : (
                  <Button
                    onClick={endCall}
                    size="lg"
                    variant="destructive"
                  >
                    <PhoneOff className="w-5 h-5 mr-2" />
                    End Call
                  </Button>
                )}
              </div>

              {/* Voice Status */}
              {isCallActive && (
                <div className="mt-6 flex items-center justify-center gap-8">
                  <div className="flex flex-col items-center">
                    <div className={`p-4 rounded-full ${isListening ? 'bg-blue-100 animate-pulse' : 'bg-gray-100'}`}>
                      {isListening ? (
                        <Mic className="w-8 h-8 text-blue-600" />
                      ) : (
                        <MicOff className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                    <p className="mt-2 text-sm font-medium text-gray-600">
                      {isListening ? 'Listening...' : 'Not Listening'}
                    </p>
                  </div>

                  <div className="flex flex-col items-center">
                    <div className={`p-4 rounded-full ${isSpeaking ? 'bg-purple-100 animate-pulse' : 'bg-gray-100'}`}>
                      {isSpeaking ? (
                        <Play className="w-8 h-8 text-purple-600" />
                      ) : (
                        <Pause className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                    <p className="mt-2 text-sm font-medium text-gray-600">
                      {isSpeaking ? 'Speaking...' : 'Silent'}
                    </p>
                  </div>
                </div>
              )}
            </Card>

            {/* Live Transcript */}
            <Card className="p-4 md:p-6">
              <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4">Live Transcript</h2>
              <div className="h-64 md:h-80 lg:h-96 overflow-y-auto space-y-3 bg-gray-50 rounded-lg p-3 md:p-4">
                {transcript.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.role === 'assistant' ? 'justify-start' : 'justify-end'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg p-3 ${
                        msg.role === 'assistant'
                          ? 'bg-purple-100 text-purple-900'
                          : 'bg-blue-100 text-blue-900'
                      }`}
                    >
                      <p className="text-xs font-medium mb-1">
                        {msg.role === 'assistant' ? 'Receptionist' : 'Caller'}
                      </p>
                      <p className="text-sm">{msg.content}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {msg.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
                
                {currentTranscript && (
                  <div className="flex justify-end">
                    <div className="max-w-[80%] rounded-lg p-3 bg-blue-50 text-blue-700 border border-blue-200">
                      <p className="text-xs font-medium mb-1">Caller (interim)</p>
                      <p className="text-sm italic">{currentTranscript}</p>
                    </div>
                  </div>
                )}
                
                <div ref={transcriptEndRef} />
              </div>
            </Card>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-4">
            {/* Extracted Caller Information */}
            <Card className="p-4 md:p-6">
              <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4">Caller Information</h2>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-500 uppercase">Name</p>
                  <p className="text-sm font-medium">
                    {extractedInfo.caller_name || 'Not provided'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Phone Number</p>
                  <p className="text-sm font-medium">
                    {extractedInfo.phone_number || 'Not provided'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Email</p>
                  <p className="text-sm font-medium">
                    {extractedInfo.email || 'Not provided'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Intent</p>
                  <p className="text-sm">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      extractedInfo.intent 
                        ? 'bg-blue-100 text-blue-800' 
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {extractedInfo.intent || 'Unknown'}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Summary</p>
                  <p className="text-sm text-gray-700">
                    {extractedInfo.message_summary || 'No summary yet'}
                  </p>
                </div>
              </div>
            </Card>

            {/* Call History */}
            <Card className="p-4 md:p-6">
              <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4">Recent Calls</h2>
              <div className="space-y-3 max-h-64 md:max-h-80 lg:max-h-96 overflow-y-auto">
                {callHistory.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">
                    No call history yet
                  </p>
                ) : (
                  callHistory.map((call) => (
                    <div
                      key={call.call_id}
                      className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                    >
                      <div className="flex justify-between items-start mb-1">
                        <p className="font-medium text-sm">
                          {call.caller_name || 'Unknown Caller'}
                        </p>
                        <span className="text-xs text-gray-500">
                          {formatDuration(call.duration)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mb-1">
                        {call.phone_number || 'No phone'}
                      </p>
                      <p className="text-xs text-gray-700 mb-2">
                        {call.summary}
                      </p>
                      <div className="flex justify-between items-center">
                        <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                          {call.intent}
                        </span>
                        <span className="text-xs text-gray-400">
                          {formatTimestamp(call.timestamp)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReceptionistAgent;
