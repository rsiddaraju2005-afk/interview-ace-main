import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Eye, Calendar, Briefcase, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const History = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const { data, error } = await supabase
        .from('interview_sessions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSessions(data || []);
    } catch (error) {
      console.error('Error loading sessions:', error);
      toast({
        title: "Error",
        description: "Failed to load interview history.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    if (status === 'completed') return 'bg-green-100 text-green-800 border-green-200';
    return 'bg-yellow-100 text-yellow-800 border-yellow-200';
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading history...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="container mx-auto max-w-5xl">
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back to Home
        </Button>

        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Interview History</h1>
          <p className="text-muted-foreground">Review your past practice sessions and track your progress</p>
        </div>

        {sessions.length === 0 ? (
          <Card className="shadow-soft">
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground mb-4">No interview sessions yet</p>
              <Button onClick={() => navigate('/setup')} className="bg-gradient-primary">
                Start Your First Interview
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {sessions.map((session) => (
              <Card
                key={session.id}
                className="shadow-soft hover:shadow-medium transition-all duration-300 cursor-pointer"
                onClick={() => {
                  if (session.status === 'completed') {
                    navigate(`/results/${session.id}`);
                  } else {
                    navigate(`/interview/${session.id}`);
                  }
                }}
              >
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-xl font-semibold text-foreground mb-1">
                            {session.job_title}
                          </h3>
                          <div className="flex flex-wrap gap-2 items-center text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {format(new Date(session.created_at), 'MMM d, yyyy')}
                            </div>
                            <span>•</span>
                            <div className="flex items-center gap-1">
                              <Briefcase className="w-4 h-4" />
                              {session.interview_type.replace('_', ' ')}
                            </div>
                          </div>
                        </div>
                        <Badge className={getStatusColor(session.status)}>
                          {session.status === 'completed' ? 'Completed' : 'In Progress'}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="bg-muted">
                          {session.experience_level.charAt(0).toUpperCase() + session.experience_level.slice(1)} Level
                        </Badge>
                        <Badge variant="outline" className="bg-muted">
                          {session.ai_personality} AI
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {session.overall_score && (
                        <div className="text-center">
                          <div className={`text-3xl font-bold ${getScoreColor(session.overall_score)}`}>
                            {session.overall_score}
                          </div>
                          <div className="text-xs text-muted-foreground">Score</div>
                        </div>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (session.status === 'completed') {
                            navigate(`/results/${session.id}`);
                          } else {
                            navigate(`/interview/${session.id}`);
                          }
                        }}
                      >
                        <Eye className="mr-2 w-4 h-4" />
                        {session.status === 'completed' ? 'View Results' : 'Continue'}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default History;