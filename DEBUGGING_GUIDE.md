# Debugging Guide for Save System Issues 🔍

## Current Issues Reported

1. **Image not loading when continuing saved story**
2. **Unable to navigate to previous pages**
3. **Console errors:** `[useGameState] Failed to fetch page: Object`

## Fixes Applied

### 1. Enhanced Error Logging
Added detailed error logging to `getStoryPage()` function:
- Now logs: error message, code, details, sessionId, and pageNumber
- Will help identify exact failure reason

### 2. Fixed Image Display on Navigation
Updated `navigateToPage()` to set both `currentScene` AND `imageUrl`:
```typescript
if (page.illustration_url) {
  setCurrentScene(page.illustration_url);
  setImageUrl(page.illustration_url); // ADDED: This was missing
}
```

### 3. Added Null Check
Added error logging when page data is null after fetch.

## How to Debug

### Step 1: Check Browser Console
After refreshing, you should now see MORE DETAILED errors:

**Before (not helpful):**
```
[useGameState] Failed to fetch page: Object
```

**After (detailed):**
```
[useGameState] Fetching page 1 for session abc-123
[useGameState] Failed to fetch page: {
  error: {...},
  message: "specific error message",
  code: "error_code",
  details: "error details",
  sessionId: "abc-123",
  pageNumber: 1
}
```

### Step 2: Test Navigation
1. Continue a saved story
2. Click the **←** button
3. Check console for:
   - `[useGameState] Fetching page X for session Y`
   - Any error messages with full details
   - `[useGameState] Successfully fetched page X`

### Step 3: Test Image Loading
1. Continue a saved story
2. Check if image appears
3. If not, check console for:
   - `[GameBook] Loaded history: X pages`
   - Whether illustration_url is present in the data

## Common Causes & Solutions

### Issue: RLS Policy Blocking Access
**Symptom:** Error code PGRST... or "permission denied"
**Solution:** User must be authenticated (anonymous auth enabled)
**Check:** Console should show `[Auth] Anonymous sign-in successful`

### Issue: Page Number Not Saved
**Symptom:** "No data found for page X"
**Solution:** Pages weren't saved properly
**Check:** Run this query in database:
```sql
SELECT session_id, page_number, illustration_url
FROM story_events
WHERE session_id = 'your-session-id'
ORDER BY page_number;
```

### Issue: Missing full_response_json
**Symptom:** Navigation works but content is empty
**Solution:** The JSON wasn't saved during gameplay
**Check:** Database query should show full_response_json is not null

### Issue: Illustration URL Not Saved
**Symptom:** Navigation works but no image
**Solution:** Image wasn't ready when page was saved
**Current Behavior:** First page might not have image (generation is async)
**Workaround:** Subsequent pages should have images

## Test Scenario

### Complete Flow Test:
1. **Start new game**
   - Console: `[GameBook] Creating new session`
   - Console: `[useGameState] Saving page 1`
   - Console: `[useGameState] Successfully saved page 1`

2. **Make first choice**
   - Console: `[GameBook] Player chose: [choice]`
   - Console: `[useGameState] Saving page 2`
   - Console: `[useGameState] Successfully saved page 2`

3. **Close book**
   - Return to story selection

4. **Continue game**
   - Console: `[GameBook] Loading existing session`
   - Console: `[GameBook] Loaded history: 2 pages`
   - **Expected:** Opens to Page 2
   - **Expected:** Image displays (if one was saved)

5. **Navigate back**
   - Click ← button
   - Console: `[useGameState] Fetching page 1 for session...`
   - Console: `[useGameState] Successfully fetched page 1`
   - **Expected:** Page 1 content displays
   - **Expected:** "You chose:" label appears
   - **Expected:** Selected choice highlighted

## Database Verification

Run this query to check your data:
```sql
SELECT 
  se.page_number,
  se.choice_selected,
  CASE WHEN se.illustration_url IS NOT NULL THEN 'YES' ELSE 'NO' END as has_image,
  CASE WHEN se.full_response_json IS NOT NULL THEN 'YES' ELSE 'NO' END as has_json,
  se.timestamp
FROM story_events se
JOIN game_sessions gs ON se.session_id = gs.id
WHERE gs.user_id = auth.uid()
ORDER BY se.timestamp DESC
LIMIT 10;
```

**Expected Results:**
- page_number: 1, 2, 3...
- has_json: YES for all rows
- has_image: MAYBE (async generation)

## If Still Not Working

### Collect This Information:
1. Full console log from page load to error
2. Session ID from console
3. Database query results for that session
4. Screenshot of the error
5. Which story type (clockwork_heist, etc.)

### Quick Fixes to Try:
1. **Hard refresh:** Ctrl+Shift+R
2. **Clear browser storage:** DevTools → Application → Clear Storage
3. **Start a NEW game** (not continue) to test saving
4. **Check Network tab:** Look for failed API requests

## Success Indicators

✅ Console shows detailed fetch logs
✅ Navigation changes page content
✅ Images load when present in database
✅ "You chose:" appears in history mode
✅ Selected choice has sparkle icon

## Next Steps

After applying these fixes:
1. **Refresh the app**
2. **Continue a saved story**
3. **Check console** for new detailed error messages
4. **Report back** with the specific error details

The enhanced logging will tell us EXACTLY what's failing! 🎯
