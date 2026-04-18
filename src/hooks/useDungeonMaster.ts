import { useState, useRef, useCallback } from "react";
import { fetchEventSource } from "@microsoft/fetch-event-source";
import { createClient } from "@supabase/supabase-js";
import type { Message, StoryContext, StoryType } from "@/types/game";

const FALLBACK_MESSAGES: Record<string, string> = {
  authentication_error: "Authentication failed. Please refresh the page.",
  rate_limit_error: "Too many requests. Please try again later.",
  invalid_request_error: "Invalid request. Please try again.",
  overloaded_error: "Service is busy. Please try again later.",
  insufficient_credits: "This website's AI credits have been exhausted. Please contact the website administrator.",
  permission_error: "AI capability is disabled by the website owner. Please contact the website administrator.",
  api_error: "Service temporarily unavailable.",
};

function getUserErrorMessage(code: string, backendMessage: string): string {
  if (backendMessage) {
    return backendMessage;
  }
  return FALLBACK_MESSAGES[code] || "Service temporarily unavailable.";
}

export function useDungeonMaster(supabaseUrl: string, supabaseAnonKey: string) {
  const [narrativeText, setNarrativeText] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const fullTextRef = useRef("");
  
  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  // Helper to clean text by removing <think> tags
  const cleanThinkTags = (text: string): string => {
    return text.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  };

  const fetchDungeonMasterResponse = useCallback(async (
    userChoice: string,
    storyContext: StoryContext,
    storyType: StoryType
  ): Promise<string> => {
    abortControllerRef.current = new AbortController();

    setNarrativeText("");
    setIsThinking(true);
    setError(null);
    fullTextRef.current = "";

    const messages: Message[] = [
      { role: "user", content: userChoice }
    ];

    const blocks = new Map<number, { type: string; content: string }>();
    let fullNarrative = "";

    try {
      await fetchEventSource(`${supabaseUrl}/functions/v1/dungeon-master`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
        body: JSON.stringify({
          messages,
          storyType,
          currentContext: storyContext
        }),
        signal: abortControllerRef.current.signal,
        
        async onopen(response) {
          console.log("[DungeonMaster] SSE connection opened, status:", response.status);
          const contentType = response.headers.get("content-type");
          
          if (!response.ok) {
            if (contentType?.includes("text/event-stream")) {
              const text = await response.text();
              const dataMatch = text.match(/data: (.+)/);
              if (dataMatch) {
                try {
                  const errorData = JSON.parse(dataMatch[1]);
                  if (errorData.type === "error" && errorData.error?.message) {
                    throw new Error(errorData.error.message);
                  }
                } catch (parseError) {
                  if (parseError instanceof Error && parseError.message !== "Unexpected token") {
                    throw parseError;
                  }
                }
              }
            }
            throw new Error(`Request failed: ${response.status}`);
          }
          
          if (!contentType?.includes("text/event-stream")) {
            throw new Error(`Expected text/event-stream, got: ${contentType}`);
          }
        },
        
        onmessage(event) {
          if (!event.data) return;
          
          // Handle [DONE] signal
          if (event.data === "[DONE]") {
            setIsThinking(false);
            return;
          }
          
          try {
            const data = JSON.parse(event.data);
            
            // Handle error events
            if (data.type === "error") {
              const errorMsg = getUserErrorMessage(
                data.error?.type || "api_error",
                data.error?.message || "Service error"
              );
              setError(errorMsg);
              setIsThinking(false);
              return;
            }
            
            // Handle K2 Think / OpenAI-style streaming format
            if (data.choices && data.choices[0]) {
              const choice = data.choices[0];
              
              // Get delta content
              const deltaContent = choice.delta?.content || "";
              
              if (deltaContent) {
                fullNarrative += deltaContent;
                fullTextRef.current = fullNarrative;
                
                // Display cleaned version (without <think> tags)
                const cleanedForDisplay = cleanThinkTags(fullNarrative);
                setNarrativeText(cleanedForDisplay);
              }
              
              // Check for finish reason
              if (choice.finish_reason) {
                setIsThinking(false);
              }
            }
            // Handle Anthropic-style format (fallback)
            else if (data.type) {
              switch (data.type) {
                case "content_block_start": {
                  blocks.set(data.index, { type: data.content_block.type, content: "" });
                  break;
                }
                case "content_block_delta": {
                  const block = blocks.get(data.index);
                  if (block?.type === "text") {
                    block.content += data.delta.text || "";
                    fullNarrative = block.content;
                    fullTextRef.current = fullNarrative;
                    
                    // Display cleaned version
                    const cleanedForDisplay = cleanThinkTags(fullNarrative);
                    setNarrativeText(cleanedForDisplay);
                  }
                  break;
                }
                case "message_stop": {
                  setIsThinking(false);
                  break;
                }
              }
            }
          } catch (parseError) {
            console.error("[DungeonMaster] Failed to parse SSE message:", event.data, parseError);
          }
        },
        onerror(err) { throw err; },
      });

      // Return the full narrative (with think tags) for parsing
      return fullTextRef.current || fullNarrative;
    } catch (err: unknown) {
      const error = err as { name?: string; message?: string };
      console.error("[DungeonMaster] Error:", error);
      if (error.name !== "AbortError") {
        const errorMessage = error.message || "Failed to get story response";
        setError(errorMessage);
        setIsThinking(false);
      }
      return "";
    }
  }, [supabaseUrl, supabaseAnonKey]);

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsThinking(false);
  }, []);

  return { narrativeText, isThinking, error, fetchDungeonMasterResponse, cancel };
}
