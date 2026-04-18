const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ImageRequest {
  sceneDescription: string;
  storyTheme: string;
  atmosphere: string;
}

function parseErrorCode(type: string, message: string): string {
  if (type !== "api_error") return type;
  
  const lowerMsg = message.toLowerCase();
  if (lowerMsg.includes("insufficient credits")) return "insufficient_credits";
  if (lowerMsg.includes("disabled")) return "permission_error";
  if (lowerMsg.includes("rate limit")) return "rate_limit_error";
  if (lowerMsg.includes("timeout")) return "overloaded_error";
  
  return type;
}

function errorResponse(status: number, message: string, code: string) {
  console.error(`[Story Art Error] ${code}: ${message}`);
  return new Response(
    JSON.stringify({ success: false, message, code }),
    { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

function successResponse(images: Array<{ url: string; meta_data?: Record<string, unknown> }>, taskId: string) {
  return new Response(
    JSON.stringify({ success: true, images, task_id: taskId }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

function parseRespPayload(respPayload: string): Array<{ url: string; meta_data?: Record<string, unknown> }> {
  try {
    const payload = JSON.parse(respPayload);
    const resources = payload.resources || [];
    return resources.map((r: { url?: string; meta_data?: Record<string, unknown> }) => ({
      url: r.url || (r.meta_data?.url as string | undefined) || "",
      meta_data: r.meta_data
    }));
  } catch (e) {
    console.error("[Story Art] Failed to parse resp_payload:", e);
    return [];
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const AI_API_TOKEN = Deno.env.get("AI_API_TOKEN_e44288b18b69");
    if (!AI_API_TOKEN) {
      return errorResponse(500, "AI service is not configured", "configuration_error");
    }

    const body: ImageRequest = await req.json();
    const { sceneDescription, storyTheme, atmosphere } = body;

    if (!sceneDescription) {
      return errorResponse(400, "Scene description is required", "invalid_request_error");
    }

    // Style mapping for different story themes
    const styleMap: Record<string, string> = {
      clockwork_heist: "Steampunk Victorian era illustration with brass gears, steam, and mechanical details. Sepia-toned engraving style.",
      last_sentinel: "Epic fantasy battle scene, medieval illuminated manuscript style with dramatic lighting and heroic composition.",
      whispers_trench: "Dark underwater horror art, 1920s vintage diving suit aesthetic, unsettling shadows and ancient architecture.",
      alchemist_debt: "Whimsical magical realism, detailed medieval alchemy laboratory with mystical lighting and enchanted atmosphere."
    };

    const artStyle = styleMap[storyTheme] || styleMap.clockwork_heist;
    
    // Atmosphere modifications
    const atmosphereModifiers: Record<string, string> = {
      darker: "Add dark shadows, ominous mood, threatening atmosphere",
      lighter: "Add warm lighting, hopeful mood, bright atmosphere",
      neutral: ""
    };

    const atmosphereMod = atmosphereModifiers[atmosphere] || "";

    const fullPrompt = `Medieval illuminated manuscript illustration: ${sceneDescription}. Style: ${artStyle}. ${atmosphereMod}. Detailed, atmospheric, story-book quality.`;

    console.log(`[Story Art] Generating illustration: ${fullPrompt.substring(0, 100)}...`);

    const response = await fetch("https://api.enter.pro/code/api/v1/ai/images", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${AI_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "doubao/seedream-4.5",
        prompt: fullPrompt,
        type: "txt_2_img",
        image_option: {
          ratio: "3:4",
          resolution: "2k",
          format: "png"
        }
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const message = errorData.error?.message || "AI service error";
      const rawCode = errorData.error?.type || "api_error";
      const code = parseErrorCode(rawCode, message);
      return errorResponse(response.status, message, code);
    }

    const data = await response.json();
    
    if (data.status === "failed") {
      return errorResponse(500, data.error || "Generation failed", "api_error");
    }

    let images: Array<{ url: string; meta_data?: Record<string, unknown> }> = [];
    
    if (data.resp_payload) {
      images = parseRespPayload(data.resp_payload);
    } else if (data.images) {
      images = data.images;
    }

    return successResponse(images, data.task_id);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Internal error";
    return errorResponse(500, errorMessage, "internal_error");
  }
});
