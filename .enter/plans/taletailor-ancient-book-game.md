# Fix Story Generation Issues - K2 API and Authentication

## Context

The story generation is failing for two critical reasons:

1. **PRIMARY ISSUE - Authentication**: Game sessions cannot be created because users are not authenticated. The RLS (Row Level Security) policies require `auth.uid()` but users are anonymous, causing 401 errors: "new row violates row-level security policy for table game_sessions"

2. **SECONDARY ISSUE - K2 API Key**: The user reports seeing "Kong Error, No API key found in request" when the K2 Think API is called, suggesting the API key may not be properly configured or passed

## Root Cause Analysis

### Issue 1: Database RLS Blocking Anonymous Users
- File: `supabase/migrations/migration_20260418_164719000`
- RLS policies require authenticated users: `WITH CHECK (auth.uid() = user_id)`
- Current app has NO authentication flow
- Users cannot create sessions → Game cannot start → Dungeon Master never called

### Issue 2: K2 API Authentication
- Secret stored as: `K2_THINK_V2_API_KEY`
- API Key value: `IFM-YqtFnzEUtIdHUrdHY`
- Possible issues:
  - Secret not entered correctly when prompted
  - Secret name mismatch
  - API key format incorrect

## Solution Approach

### Part 1: Enable Anonymous Authentication

1. **Configure Supabase for anonymous users**
   - Use `supabase_configure_auth` to enable anonymous users
   - Enable auto-confirm for seamless experience

2. **Add automatic anonymous sign-in to Index page**
   - Check if user is authenticated on mount
   - If not, automatically sign in anonymously
   - Store session for game persistence
   - File: `src/pages/Index.tsx`

3. **Update GameBook to ensure auth before session creation**
   - File: `src/components/GameBook.tsx`
   - Ensure user is signed in before creating game session

### Part 2: Fix K2 API Key Configuration

1. **Verify and re-add K2 API key**
   - Delete existing secret
   - Re-add with correct value: `IFM-YqtFnzEUtIdHUrdHY`
   - Ensure exact value with no whitespace

2. **Add logging to dungeon-master Edge Function**
   - Log when API key is retrieved
   - Log the request being sent (without exposing full key)
   - Log K2 API response status
   - File: `supabase/functions/dungeon-master/index.ts`

3. **Test K2 API call format**
   - Verify Authorization header format: `Bearer {key}`
   - Ensure model name is correct: `MBZUAI-IFM/K2-Think-v2`
   - Check endpoint: `https://api.k2think.ai/v1/chat/completions`

### Part 3: Add Error Handling & User Feedback

1. **Show authentication errors in UI**
   - Display if anonymous sign-in fails
   - Add retry mechanism

2. **Show session creation errors**
   - Display RLS policy errors clearly
   - Suggest solutions to user

3. **Show AI generation errors**
   - Display K2 API errors in readable format
   - Show "retrying..." state

## Implementation Steps

### Step 1: Enable Anonymous Auth
```typescript
// Use supabase_configure_auth tool
{
  external_anonymous_users_enabled: true,
  auto_confirm_email: true,
  disable_signup: false
}
```

### Step 2: Update Index.tsx
```typescript
// Add authentication check and auto-sign-in
useEffect(() => {
  const initAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      // Sign in anonymously
      await supabase.auth.signInAnonymously();
    }
  };
  initAuth();
}, []);
```

### Step 3: Update GameBook.tsx
```typescript
// Before createSession, ensure user is authenticated
const handleStoryStart = async (storyType: StoryType) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    console.error("User not authenticated");
    return;
  }
  
  const newSession = await createSession(storyType);
  // ... rest of logic
};
```

### Step 4: Re-configure K2 API Secret
```bash
# Call supabase_add_secret again
# Name: K2_THINK_V2_API_KEY
# Value: IFM-YqtFnzEUtIdHUrdHY
```

### Step 5: Enhance Edge Function Logging
```typescript
// In dungeon-master/index.ts
console.log(`[K2] API Key loaded: ${K2_API_KEY ? 'YES (length: ' + K2_API_KEY.length + ')' : 'NO'}`);
console.log(`[K2] Calling API for story: ${storyType}`);

// After fetch
console.log(`[K2] Response status: ${response.status}`);
if (!response.ok) {
  const errorText = await response.text();
  console.error(`[K2] Error response:`, errorText);
}
```

## Critical Files to Modify

1. **src/pages/Index.tsx** - Add anonymous authentication
2. **src/components/GameBook.tsx** - Ensure user auth before session creation
3. **supabase/functions/dungeon-master/index.ts** - Enhanced logging
4. **Supabase Configuration** - Enable anonymous users

## Verification Steps

### Test 1: Authentication Flow
1. Clear browser data
2. Open app
3. Check console: Should see automatic anonymous sign-in
4. Verify: `supabase.auth.getUser()` returns a user

### Test 2: Session Creation
1. Select a story card
2. Check network: POST to game_sessions should succeed (200)
3. Verify: Session created with user_id populated

### Test 3: K2 API Call
1. After session creation, story should generate
2. Check network: POST to dungeon-master function
3. Check Edge Function logs: Should see K2 API call logging
4. Verify: Story narrative appears with choices

### Test 4: End-to-End Story Flow
1. Select story → Should see opening narrative
2. Make choice → Should see continuation
3. Check database → Events should be saved
4. Verify UI → Inventory, stats, choices all display

## Expected Results

✅ Users automatically signed in anonymously
✅ Game sessions created successfully
✅ K2 Think V2 generates story narratives
✅ Choices display correctly
✅ Story events saved to database
✅ Complete game flow functional

## Rollback Plan

If issues persist:
1. Check Supabase auth configuration
2. Verify K2 API key in secrets (no typos, whitespace)
3. Test K2 API directly with curl
4. Add even more detailed logging
5. Consider temporary: Disable RLS for testing (NOT for production)

## Success Criteria

- ✅ User can select a story and see opening narrative
- ✅ Choices display and are clickable
- ✅ Story continues when choices are made
- ✅ No 401 errors in console
- ✅ No Kong errors in network tab
- ✅ Database records created for sessions and events
