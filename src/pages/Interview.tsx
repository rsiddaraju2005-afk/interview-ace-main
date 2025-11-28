import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Loader2, Send, StopCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const Interview = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionData, setSessionData] = useState<any>(null);
  const [initializing, setInitializing] = useState(true);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadSession();
  }, [sessionId]);

  const loadSession = async () => {
    try {
      const { data, error } = await supabase
        .from('interview_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (error) throw error;
      setSessionData(data);

      // Load existing messages
      const { data: existingMessages, error: messagesError } = await supabase
        .from('interview_messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });

      if (messagesError) throw messagesError;

      if (existingMessages && existingMessages.length > 0) {
        setMessages(existingMessages.map(m => ({
          role: m.role === 'interviewer' ? 'assistant' : 'user',
          content: m.content
        })));
        setInitializing(false);
      } else {
        // Start the interview with first question
        await startInterview(data);
      }
    } catch (error) {
      console.error('Error loading session:', error);
      toast({
        title: "Error",
        description: "Failed to load interview session.",
        variant: "destructive",
      });
    }
  };

  const startInterview = async (session: any) => {
    setLoading(true);
    try {
      const response = await supabase.functions.invoke('ai-interview', {
        body: {
          messages: [{
            role: 'user',
            content: 'Hello, I\'m ready to begin the interview.'
          }],
          jobDescription: session.job_description,
          experienceLevel: session.experience_level,
          interviewType: session.interview_type,
          personality: session.ai_personality,
        }
      });

      if (response.error) throw response.error;

      const firstQuestion = response.data.message;
      
      // Save to database
      await supabase.from('interview_messages').insert({
        session_id: sessionId,
        role: 'interviewer',
        content: firstQuestion,
      });

      setMessages([{ role: 'assistant', content: firstQuestion }]);
    } catch (error: any) {
      console.error('Error starting interview:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to start interview.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setInitializing(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput("");
    
    // Add user message to UI
    const newMessages = [...messages, { role: 'user' as const, content: userMessage }];
    setMessages(newMessages);

    // Save user message to database
    await supabase.from('interview_messages').insert({
      session_id: sessionId,
      role: 'candidate',
      content: userMessage,
    });

    setLoading(true);

    try {
      const response = await supabase.functions.invoke('ai-interview', {
        body: {
          messages: newMessages,
          jobDescription: sessionData.job_description,
          experienceLevel: sessionData.experience_level,
          interviewType: sessionData.interview_type,
          personality: sessionData.ai_personality,
        }
      });

      if (response.error) throw response.error;

      const aiResponse = response.data.message;
      
      // Save AI response to database
      await supabase.from('interview_messages').insert({
        session_id: sessionId,
        role: 'interviewer',
        content: aiResponse,
      });

      setMessages([...newMessages, { role: 'assistant', content: aiResponse }]);
    } catch (error: any) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to send message.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const endInterview = () => {
    navigate(`/results/${sessionId}`);
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">Preparing your interview...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="border-b border-border bg-card shadow-soft">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Mock Interview</h1>
            <p className="text-sm text-muted-foreground">{sessionData?.job_title}</p>
          </div>
          <Button
            onClick={endInterview}
            variant="outline"
            className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
          >
            <StopCircle className="mr-2 w-4 h-4" />
            End Interview
          </Button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        <div className="container mx-auto px-4 py-8 max-w-4xl space-y-6">
          {messages.map((message, index) => (
            <Card
              key={index}
              className={`p-6 ${
                message.role === 'assistant'
                  ? 'bg-primary/5 border-primary/20'
                  : 'bg-card border-border'
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    message.role === 'assistant'
                      ? 'bg-gradient-primary text-primary-foreground'
                      : 'bg-secondary text-secondary-foreground'
                  }`}
                >
                  {message.role === 'assistant' ? 'AI' : 'You'}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-muted-foreground mb-2">
                    {message.role === 'assistant' ? 'Interviewer' : 'You'}
                  </p>
                  <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                    {message.content}
                  </p>
                </div>
              </div>
            </Card>
          ))}
          {loading && (
            <Card className="p-6 bg-primary/5 border-primary/20">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-primary-foreground" />
                </div>
                <p className="text-muted-foreground">Interviewer is thinking...</p>
              </div>
            </Card>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-border bg-card shadow-soft">
        <div className="container mx-auto px-4 py-4 max-w-4xl">
          <div className="flex gap-4">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Type your response... (Press Enter to send, Shift+Enter for new line)"
              className="min-h-[80px] resize-none"
              disabled={loading}
            />
            <Button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="self-end bg-gradient-primary hover:opacity-90"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Take your time to think through your responses. There's no time limit.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Interview;