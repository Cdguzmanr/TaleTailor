const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const AI_API_TOKEN = Deno.env.get("AI_API_TOKEN_e44288b18b69");
    if (!AI_API_TOKEN) {
      const errorSSE = `event: error\ndata: ${JSON.stringify({
        type: "error",
        error: { type: "configuration_error", message: "AI service is not configured" }
      })}\n\n`;
      return new Response(errorSSE, {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" }
      });
    }

    const { messages, storyType, currentContext } = await req.json();

    // Story-specific system prompts
    const storyPrompts = {
      clockwork_heist: `You are the Dungeon Master for "The Clockwork Heist" - a steampunk investigative mystery. The player is a disgraced detective who must find the stolen 'Heart of the City' before the oxygen fans stop in 24 clock-ticks. Create atmospheric, consequence-driven narratives with mechanical details, steam-punk aesthetics, and time pressure. Each choice should have meaningful consequences.`,
      
      last_sentinel: `You are the Dungeon Master for "The Last Sentinel of Aethelgard" - a fantasy war story. The player is the lone survivor guarding a mountain pass against shadow-constructs while civilians escape. Create heroic, desperate narratives with tactical decisions, sacrifice, and the weight of responsibility. Describe the shadow creatures vividly.`,
      
      whispers_trench: `You are the Dungeon Master for "Whispers of the Trench" - a 1920s mythical horror story. The player is a deep-sea diver stranded in a ruined underwater city. Oxygen is currency. The statues are moving. Create unsettling, atmospheric horror with cosmic dread, limited resources, and the constant question: what's real?`,
      
      alchemist_debt: `You are the Dungeon Master for "The Alchemist's Debt" - a magic/stealth adventure. The player has been turned into a crow and must find three legendary ingredients in a palace to reverse the spell, while avoiding the house cat. Create clever, magical narratives with puzzle elements, stealth mechanics, and whimsical danger.`
    };

    const systemPrompt = storyPrompts[storyType] || storyPrompts.clockwork_heist;
    
    const fullMessages = [
      {
        role: "user",
        content: `${systemPrompt}\n\nCurrent game context: ${JSON.stringify(currentContext)}\n\nGenerate the next story beat based on the player's last action. Format your response as JSON with this structure:
{
  "narrative": "The story text describing what happens",
  "choices": ["Choice 1", "Choice 2", "Choice 3"],
  "atmosphereChange": "lighter|darker|neutral",
  "inventoryUpdate": [],
  "moralShift": 0
}

Keep narratives vivid and immersive (2-4 paragraphs). Make choices meaningful and distinct.`
      }
    ];

    const response = await fetch("https://api.enter.pro/code/api/v1/ai/messages", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${AI_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "anthropic/claude-sonnet-4.5",
        messages: [...messages, ...fullMessages],
        stream: true,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      let errorMessage = "AI service error";
      let errorCode = "api_error";
      
      const dataMatch = text.match(/data: (.+)/);
      if (dataMatch) {
        try {
          const errorData = JSON.parse(dataMatch[1]);
          errorMessage = errorData.error?.message || errorMessage;
          errorCode = errorData.error?.type || errorCode;
        } catch { /* use defaults */ }
      }
      
      const errorSSE = `event: error\ndata: ${JSON.stringify({
        type: "error",
        error: { type: errorCode, message: errorMessage }
      })}\n\n`;
      
      return new Response(errorSSE, {
        status: response.status,
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" }
      });
    }

    return new Response(response.body, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    const errorSSE = `event: error\ndata: ${JSON.stringify({
      type: "error",
      error: { type: "internal_error", message: error.message }
    })}\n\n`;
    
    return new Response(errorSSE, {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" }
    });
  }
});