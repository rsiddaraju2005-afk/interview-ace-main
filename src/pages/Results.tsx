import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, TrendingUp, Target, Lightbulb, CheckCircle2, AlertCircle, Loader2, Home } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const Results = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [analysis, setAnalysis] = useState<any>(null);
  const [sessionData, setSessionData] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);

  useEffect(() => {
    loadResults();
  }, [sessionId]);

  const loadResults = async () => {
    try {
      // Load session
      const { data: session, error: sessionError } = await supabase
        .from('interview_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (sessionError) throw sessionError;
      setSessionData(session);

      // Load messages
      const { data: msgs, error: msgsError } = await supabase
        .from('interview_messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });

      if (msgsError) throw msgsError;
      setMessages(msgs);

      // Check if feedback already exists
      const { data: existingFeedback } = await supabase
        .from('interview_feedback')
        .select('*')
        .eq('session_id', sessionId)
        .single();

      if (existingFeedback) {
        setAnalysis({
          overallScore: session.overall_score,
          strengths: existingFeedback.strengths,
          weaknesses: existingFeedback.weaknesses,
          keywordRelevanceScore: existingFeedback.keyword_relevance_score,
          clarityScore: existingFeedback.clarity_score,
          starMethodScore: existingFeedback.star_method_score,
          suggestions: existingFeedback.suggestions,
        });
        setLoading(false);
      } else {
        // Generate analysis
        await generateAnalysis(session, msgs);
      }
    } catch (error) {
      console.error('Error loading results:', error);
      toast({
        title: "Error",
        description: "Failed to load interview results.",
        variant: "destructive",
      });
    }
  };

  const generateAnalysis = async (session: any, msgs: any[]) => {
    try {
      const response = await supabase.functions.invoke('analyze-interview', {
        body: {
          messages: msgs.map(m => ({
            role: m.role === 'interviewer' ? 'assistant' : 'user',
            content: m.content
          })),
          jobDescription: session.job_description,
          experienceLevel: session.experience_level,
          interviewType: session.interview_type,
        }
      });

      if (response.error) throw response.error;

      const result = response.data;
      setAnalysis(result);

      // Save feedback to database
      await supabase.from('interview_feedback').insert({
        session_id: sessionId,
        strengths: result.strengths,
        weaknesses: result.weaknesses,
        keyword_relevance_score: result.keywordRelevanceScore,
        clarity_score: result.clarityScore,
        star_method_score: result.starMethodScore,
        suggestions: result.suggestions,
      });

      // Update session with overall score
      await supabase
        .from('interview_sessions')
        .update({ 
          overall_score: result.overallScore,
          status: 'completed'
        })
        .eq('id', sessionId);

    } catch (error: any) {
      console.error('Error generating analysis:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to analyze interview.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">Analyzing your performance...</p>
          <p className="text-sm text-muted-foreground">This may take a moment</p>
        </div>
      </div>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="container mx-auto max-w-5xl">
        <div className="flex items-center justify-between mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate('/history')}
          >
            <ArrowLeft className="mr-2 w-4 h-4" />
            Back to History
          </Button>
          
          <Button
            onClick={() => navigate('/')}
            variant="outline"
          >
            <Home className="mr-2 w-4 h-4" />
            Home
          </Button>
        </div>

        {/* Overall Score */}
        <Card className="mb-8 shadow-medium border-primary/20">
          <CardHeader className="bg-gradient-primary text-primary-foreground">
            <CardTitle className="text-3xl text-center">Interview Results</CardTitle>
            <p className="text-center text-primary-foreground/90">{sessionData?.job_title}</p>
          </CardHeader>
          <CardContent className="pt-8">
            <div className="text-center space-y-4">
              <div className={`text-6xl font-bold ${getScoreColor(analysis.overallScore)}`}>
                {analysis.overallScore}
              </div>
              <p className="text-xl text-muted-foreground">Overall Performance Score</p>
              <Progress value={analysis.overallScore} className="h-3" />
            </div>
          </CardContent>
        </Card>

        {/* Detailed Scores */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <ScoreCard
            title="Keyword Relevance"
            score={analysis.keywordRelevanceScore}
            icon={<Target className="w-6 h-6" />}
          />
          <ScoreCard
            title="Clarity & Conciseness"
            score={analysis.clarityScore}
            icon={<CheckCircle2 className="w-6 h-6" />}
          />
          <ScoreCard
            title="STAR Method"
            score={analysis.starMethodScore}
            icon={<TrendingUp className="w-6 h-6" />}
          />
        </div>

        {/* Strengths */}
        <Card className="mb-8 shadow-soft">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-600">
              <CheckCircle2 className="w-6 h-6" />
              Your Strengths
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {analysis.strengths.map((strength: string, index: number) => (
              <div key={index} className="flex gap-3">
                <Badge variant="outline" className="bg-green-50 border-green-200 text-green-700 px-3">
                  {index + 1}
                </Badge>
                <p className="text-foreground leading-relaxed">{strength}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Weaknesses */}
        <Card className="mb-8 shadow-soft">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-600">
              <AlertCircle className="w-6 h-6" />
              Areas for Improvement
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {analysis.weaknesses.map((weakness: string, index: number) => (
              <div key={index} className="flex gap-3">
                <Badge variant="outline" className="bg-amber-50 border-amber-200 text-amber-700 px-3">
                  {index + 1}
                </Badge>
                <p className="text-foreground leading-relaxed">{weakness}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Suggestions */}
        <Card className="mb-8 shadow-soft">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary">
              <Lightbulb className="w-6 h-6" />
              Actionable Suggestions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {analysis.suggestions.map((suggestion: string, index: number) => (
              <div key={index} className="flex gap-3">
                <Badge variant="outline" className="bg-primary/10 border-primary/20 text-primary px-3">
                  {index + 1}
                </Badge>
                <p className="text-foreground leading-relaxed">{suggestion}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Separator className="my-8" />

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            onClick={() => navigate('/setup')}
            size="lg"
            className="bg-gradient-primary hover:opacity-90 shadow-glow"
          >
            Practice Another Interview
          </Button>
          <Button
            onClick={() => navigate(`/interview/${sessionId}`)}
            size="lg"
            variant="outline"
          >
            Review Interview Transcript
          </Button>
        </div>
      </div>
    </div>
  );
};

const ScoreCard = ({ title, score, icon }: { title: string, score: number, icon: React.ReactNode }) => {
  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <Card className="shadow-soft hover:shadow-medium transition-shadow">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-4">
          <div className="text-primary">{icon}</div>
          <div className={`text-3xl font-bold ${getScoreColor(score)}`}>{score}</div>
        </div>
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <Progress value={score} className="h-2 mt-3" />
      </CardContent>
    </Card>
  );
};

export default Results;