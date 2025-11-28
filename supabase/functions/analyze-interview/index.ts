import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      messages, 
      jobDescription, 
      experienceLevel,
      interviewType 
    } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const analysisPrompt = `You are an expert interview evaluator. Analyze this interview performance and provide detailed, constructive feedback.

JOB DESCRIPTION:
${jobDescription}

CANDIDATE EXPERIENCE LEVEL: ${experienceLevel}
INTERVIEW TYPE: ${interviewType}

INTERVIEW TRANSCRIPT:
${messages.map((m: any) => `${m.role === 'user' ? 'CANDIDATE' : 'INTERVIEWER'}: ${m.content}`).join('\n\n')}

Provide a comprehensive analysis in the following JSON format:
{
  "overallScore": <number 1-100>,
  "strengths": [<array of 3-5 specific strengths with examples from the interview>],
  "weaknesses": [<array of 3-5 specific areas for improvement>],
  "keywordRelevanceScore": <number 1-100, how well they used job-relevant terms>,
  "clarityScore": <number 1-100, how clear and concise their answers were>,
  "starMethodScore": <number 1-100, how well they structured behavioral answers>,
  "suggestions": [<array of 5-7 specific, actionable improvement suggestions>]
}

Be specific, constructive, and encouraging. Reference actual moments from the interview.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'user', content: analysisPrompt }
        ],
        stream: false,
        tools: [
          {
            type: "function",
            function: {
              name: "analyze_interview_performance",
              description: "Analyze interview performance and provide structured feedback",
              parameters: {
                type: "object",
                properties: {
                  overallScore: { type: "number", minimum: 1, maximum: 100 },
                  strengths: { 
                    type: "array", 
                    items: { type: "string" },
                    minItems: 3,
                    maxItems: 5
                  },
                  weaknesses: { 
                    type: "array", 
                    items: { type: "string" },
                    minItems: 3,
                    maxItems: 5
                  },
                  keywordRelevanceScore: { type: "number", minimum: 1, maximum: 100 },
                  clarityScore: { type: "number", minimum: 1, maximum: 100 },
                  starMethodScore: { type: "number", minimum: 1, maximum: 100 },
                  suggestions: { 
                    type: "array", 
                    items: { type: "string" },
                    minItems: 5,
                    maxItems: 7
                  }
                },
                required: ["overallScore", "strengths", "weaknesses", "keywordRelevanceScore", "clarityScore", "starMethodScore", "suggestions"],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "analyze_interview_performance" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
          {
            status: 429,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI credits depleted. Please add credits to continue.' }),
          {
            status: 402,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      throw new Error('AI gateway error');
    }

    const data = await response.json();
    const toolCall = data.choices[0].message.tool_calls?.[0];
    
    if (!toolCall || !toolCall.function.arguments) {
      throw new Error('No structured output received from AI');
    }
    
    const analysis = JSON.parse(toolCall.function.arguments);
    
    return new Response(
      JSON.stringify(analysis),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in analyze-interview function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});