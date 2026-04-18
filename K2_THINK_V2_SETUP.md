# Connecting K2 Think V2 to TaleTailor

## Overview
K2 Think V2 is a powerful AI model that will serve as the "Dungeon Master brain" for TaleTailor. This guide will help you connect your K2 Think V2 API to the application.

## Prerequisites
- K2 Think V2 API key from your provider
- Access to the TaleTailor project

## Step-by-Step Setup

### Step 1: Add Your K2 Think V2 API Key

You need to securely store your K2 Think V2 API key in Enter Cloud secrets:

1. **Obtain your K2 Think V2 API key** from your provider
2. **Run the add secret command** - I'll guide you through this interactively

Once you provide your API key, I'll:
- Store it securely as `K2_THINK_V2_API_KEY`
- Update the dungeon-master Edge Function to use K2 Think V2
- Configure the proper API endpoints

### Step 2: Update the Edge Function

The dungeon-master Edge Function needs to be updated to call the K2 Think V2 API instead of the current LLM service.

**K2 Think V2 API Configuration:**
- **Endpoint**: (You'll need to provide this - typically something like `https://api.k2.ai/v2/chat/completions`)
- **Authentication**: Bearer token with your API key
- **Model**: `k2-think-v2` (or the specific model identifier)

### Step 3: Test the Integration

After setup, you can test by:
1. Starting a new story
2. Making choices
3. Verifying the AI responses are coming from K2 Think V2

## Technical Details

### API Request Format
```typescript
{
  method: "POST",
  headers: {
    "Authorization": `Bearer ${K2_THINK_V2_API_KEY}`,
    "Content-Type": "application/json"
  },
  body: {
    model: "k2-think-v2",
    messages: [...],
    stream: true,
    temperature: 0.7,
    max_tokens: 2000
  }
}
```

### Expected Response Format
K2 Think V2 should return responses compatible with the OpenAI chat completion format (streaming SSE).

## Ready to Connect?

**Please provide the following information:**

1. **K2 Think V2 API Key**: Your secret API key
2. **API Base URL**: The base endpoint (e.g., `https://api.k2.ai/v2`)
3. **Model Name**: The exact model identifier (e.g., `k2-think-v2`)

Once you provide these, I'll complete the integration immediately!
