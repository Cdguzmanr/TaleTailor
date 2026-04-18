import { useState, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";
import { FunctionsHttpError, FunctionsRelayError, FunctionsFetchError } from "@supabase/supabase-js";

interface GenerateOptions {
  sceneDescription: string;
  storyTheme: string;
  atmosphere: 'lighter' | 'darker' | 'neutral';
}

interface EdgeFunctionResponse {
  success: boolean;
  images?: Array<{ url: string; meta_data?: Record<string, unknown> }>;
  task_id?: string;
  message?: string;
  code?: string;
}

const FALLBACK_MESSAGES: Record<string, string> = {
  authentication_error: "Authentication failed. Please refresh the page.",
  rate_limit_error: "Too many requests. Please try again later.",
  invalid_request_error: "Invalid request. Please try again.",
  overloaded_error: "Service is busy. Please try again later.",
  insufficient_credits: "This website's AI credits have been exhausted. Please contact the website administrator.",
  permission_error: "AI capability is disabled by the website owner. Please contact the website administrator.",
  api_error: "Service temporarily unavailable.",
  not_found_error: "Resource not found.",
  internal_error: "Service error. Please try again later.",
};

function getUserMessage(code: string, backendMessage: string): string {
  if (backendMessage) {
    return backendMessage;
  }
  return FALLBACK_MESSAGES[code] || "Service temporarily unavailable.";
}

export function useStoryArt(supabaseUrl: string, supabaseAnonKey: string) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  const generateIllustration = useCallback(async (options: GenerateOptions): Promise<string | null> => {
    setIsGenerating(true);
    setError(null);

    try {
      const { data, error: invokeError } = await supabase.functions.invoke<EdgeFunctionResponse>(
        "generate-story-art",
        { body: options }
      );

      if (invokeError) {
        if (invokeError instanceof FunctionsHttpError) {
          const errorBody = await invokeError.context.json();
          throw new Error(getUserMessage(errorBody.code || "api_error", errorBody.message || "Request failed"));
        }
        if (invokeError instanceof FunctionsRelayError) {
          throw new Error("Network connection error. Please check your network and try again.");
        }
        if (invokeError instanceof FunctionsFetchError) {
          throw new Error("Network request failed. Please try again later.");
        }
        throw new Error(invokeError.message || "Network request failed");
      }

      if (!data) {
        throw new Error("No response data received");
      }

      if (data.success === false) {
        const errorMessage = getUserMessage(
          data.code || "api_error",
          data.message || "Request failed"
        );
        throw new Error(errorMessage);
      }

      if (data.success === true && data.images && data.images.length > 0) {
        const url = data.images[0].url;
        setImageUrl(url);
        return url;
      }

      throw new Error("Image generation failed. Please try again.");
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to generate illustration";
      setError(errorMessage);
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, [supabase]);

  return { imageUrl, isGenerating, error, generateIllustration };
}
