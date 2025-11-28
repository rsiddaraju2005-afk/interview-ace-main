import { Button } from "@/components/ui/button";
import { ArrowRight, Brain, Target, TrendingUp, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero opacity-5"></div>
        <div className="container mx-auto px-4 py-20 relative">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted border border-border">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">AI-Powered Interview Practice</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold text-foreground leading-tight">
              Master Your Next
              <span className="bg-gradient-primary bg-clip-text text-transparent"> Interview</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
              Practice with AI interviewers that adapt to your experience level. 
              Get detailed feedback to improve your skills and land your dream job.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
              <Button 
                size="lg" 
                onClick={() => navigate('/setup')}
                className="group bg-primary hover:bg-primary/90 text-primary-foreground shadow-glow transition-all duration-300 hover:scale-105"
              >
                Start Practice Session
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => navigate('/history')}
                className="border-primary/20 hover:border-primary hover:bg-primary/5"
              >
                View Past Sessions
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-16 text-foreground">
            Why Practice With Us?
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <FeatureCard
              icon={<Brain className="w-8 h-8 text-primary" />}
              title="Adaptive AI Interviewer"
              description="Our AI adapts to your experience level and the specific job you're applying for, asking relevant questions that mirror real interviews."
            />
            
            <FeatureCard
              icon={<Target className="w-8 h-8 text-accent" />}
              title="Detailed Feedback"
              description="Get comprehensive analysis on your strengths, weaknesses, and specific areas to improve with actionable suggestions."
            />
            
            <FeatureCard
              icon={<TrendingUp className="w-8 h-8 text-primary" />}
              title="Track Your Progress"
              description="Review past sessions, see your improvement over time, and identify patterns in your interview performance."
            />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-16 text-foreground">
            How It Works
          </h2>
          
          <div className="max-w-4xl mx-auto space-y-8">
            <StepCard
              number="1"
              title="Set Up Your Interview"
              description="Paste the job description, select your experience level, and choose the interview style that matches your needs."
            />
            
            <StepCard
              number="2"
              title="Practice Live"
              description="Engage in a realistic interview conversation with our AI. Answer questions naturally and receive follow-up questions based on your responses."
            />
            
            <StepCard
              number="3"
              title="Get Feedback"
              description="Receive detailed analysis on your performance including strengths, areas for improvement, and specific suggestions to help you excel."
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-hero">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <h2 className="text-3xl md:text-5xl font-bold text-primary-foreground">
              Ready to Ace Your Interview?
            </h2>
            <p className="text-xl text-primary-foreground/90">
              Start practicing today and gain the confidence you need to succeed.
            </p>
            <Button 
              size="lg"
              variant="secondary"
              onClick={() => navigate('/setup')}
              className="shadow-glow hover:scale-105 transition-all duration-300"
            >
              Begin Your First Session
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

const FeatureCard = ({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) => (
  <div className="bg-card border border-border rounded-2xl p-8 shadow-soft hover:shadow-medium transition-all duration-300 hover:-translate-y-1">
    <div className="w-16 h-16 bg-primary/10 rounded-xl flex items-center justify-center mb-6">
      {icon}
    </div>
    <h3 className="text-xl font-semibold mb-4 text-card-foreground">{title}</h3>
    <p className="text-muted-foreground leading-relaxed">{description}</p>
  </div>
);

const StepCard = ({ number, title, description }: { number: string, title: string, description: string }) => (
  <div className="flex gap-6 items-start">
    <div className="flex-shrink-0 w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center text-primary-foreground font-bold text-lg shadow-glow">
      {number}
    </div>
    <div>
      <h3 className="text-2xl font-semibold mb-2 text-foreground">{title}</h3>
      <p className="text-muted-foreground text-lg leading-relaxed">{description}</p>
    </div>
  </div>
);

export default Index;