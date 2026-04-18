const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const K2_API_KEY = Deno.env.get("K2_THINK_V2_API_KEY");
    console.log(`[K2] API Key status: ${K2_API_KEY ? `Loaded (length: ${K2_API_KEY.length})` : 'MISSING'}`);
    
    if (!K2_API_KEY) {
      const errorSSE = `event: error\ndata: ${JSON.stringify({
        type: "error",
        error: { type: "configuration_error", message: "K2 Think V2 API key is not configured" }
      })}\n\n`;
      return new Response(errorSSE, {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" }
      });
    }

    const { messages, storyType, currentContext } = await req.json();
    console.log(`[K2] Generating story for: ${storyType}`);

    // Story-specific system prompts
    const storyPrompts: Record<string, string> = {
      clockwork_heist: `You are the Dungeon Master for "The Clockwork Heist" - a steampunk investigative mystery. The player is a disgraced detective who must find the stolen 'Heart of the City' before the oxygen fans stop in 24 clock-ticks. Create atmospheric, consequence-driven narratives with mechanical details, steam-punk aesthetics, and time pressure. Each choice should have meaningful consequences.`,
      
      last_sentinel: `You are the Dungeon Master for "The Last Sentinel of Aethelgard" - a fantasy war story. The player is the lone survivor guarding a mountain pass against shadow-constructs while civilians escape. Create heroic, desperate narratives with tactical decisions, sacrifice, and the weight of responsibility. Describe the shadow creatures vividly.`,
      
      whispers_trench: `You are the Dungeon Master for "Whispers of the Trench" - a 1920s mythical horror story. The player is a deep-sea diver stranded in a ruined underwater city. Oxygen is currency. The statues are moving. Create unsettling, atmospheric horror with cosmic dread, limited resources, and the constant question: what's real?`,
      
      alchemist_debt: `You are the Dungeon Master for "The Alchemist's Debt" - a magic/stealth adventure. The player has been turned into a crow and must find three legendary ingredients in a palace to reverse the spell, while avoiding the house cat. Create clever, magical narratives with puzzle elements, stealth mechanics, and whimsical danger.`
    };

    const systemPrompt = storyPrompts[storyType] || storyPrompts.clockwork_heist;
    
    const fullPrompt = `${systemPrompt}\n\nCurrent game context: ${JSON.stringify(currentContext)}\n\nGenerate the next story beat based on the player's last action. Format your response as JSON with this structure:
{
  "narrative": "The story text describing what happens (2-4 vivid, immersive paragraphs)",
  "choices": ["Choice 1 (meaningful action)", "Choice 2 (different approach)", "Choice 3 (alternative path)"],
  "atmosphereChange": "lighter|darker|neutral",
  "inventoryUpdate": ["item1", "item2"],
  "moralShift": 0
}

IMPORTANT: 
- Make choices clear and distinct
- Each choice should lead to a different outcome
- Keep the story moving forward with purpose
- Avoid vague or redundant options
- Ensure narratives are engaging and descriptive

Return ONLY the JSON, no additional text.`;

    const k2Messages = [
      {
        role: "system",
        content: systemPrompt
      },
      ...messages,
      {
        role: "user",
        content: fullPrompt
      }
    ];

    console.log(`[K2] Calling K2 Think API at: https://api.k2think.ai/v1/chat/completions`);
    console.log(`[K2] Request model: MBZUAI-IFM/K2-Think-v2`);

    const response = await fetch("https://api.k2think.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${K2_API_KEY}`,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        model: "MBZUAI-IFM/K2-Think-v2",
        messages: k2Messages,
        stream: true,
        temperature: 0.7,
        max_tokens: 2000
      }),
    });

    console.log(`[K2] Response status: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      const text = await response.text();
      console.error(`[K2] Error response body:`, text);
      
      let errorMessage = "K2 Think V2 service error";
      let errorCode = "api_error";
      
      try {
        const errorData = JSON.parse(text);
        errorMessage = errorData.error?.message || errorData.message || errorMessage;
        errorCode = errorData.error?.type || errorData.code || errorCode;
      } catch {
        // Try to extract from SSE format
        const dataMatch = text.match(/data: (.+)/);
        if (dataMatch) {
          try {
            const errorData = JSON.parse(dataMatch[1]);
            errorMessage = errorData.error?.message || errorMessage;
            errorCode = errorData.error?.type || errorCode;
          } catch { /* use defaults */ }
        }
      }
      
      console.error(`[K2] Error: ${errorCode} - ${errorMessage}`);
      
      const errorSSE = `event: error\ndata: ${JSON.stringify({
        type: "error",
        error: { type: errorCode, message: errorMessage }
      })}\n\n`;
      
      return new Response(errorSSE, {
        status: response.status,
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" }
      });
    }

    console.log(`[K2] Successfully received response, streaming to client...`);

    // Stream the response back to the client
    return new Response(response.body, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Internal error";
    console.error("[K2] Exception:", error);
    
    const errorSSE = `event: error\ndata: ${JSON.stringify({
      type: "error",
      error: { type: "internal_error", message: errorMessage }
    })}\n\n`;
    
    return new Response(errorSSE, {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" }
    });
  }
});