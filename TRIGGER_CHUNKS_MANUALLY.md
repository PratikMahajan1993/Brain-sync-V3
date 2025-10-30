# How to Trigger Chunk Generation for Existing Knowledge Files

## Problem
You have knowledge files in the database that don't have chunks yet. The edge function `generate-chunks-stream` is ready to generate them.

## Solution 1: Use the Script (Automated)

Run the script to automatically process all files needing chunks:

```bash
npm run trigger-chunks
```

This will:
1. Find all knowledge files with `chunk_count = 0` or `processing_status = 'pending'`
2. Trigger chunk generation for each file via the edge function
3. Show progress and status

## Solution 2: Manual Trigger via Browser Console (Direct)

1. Open your Brain Sync app in the browser
2. Open Developer Tools (F12)
3. Go to the Console tab
4. Run this code:

```javascript
// Get all knowledge files
const { data: files } = await supabase
  .from('knowledge_files')
  .select('id, title, processing_status, chunk_count')
  .order('created_at', { ascending: false });

console.log('Files found:', files);

// Trigger chunk generation for each file
for (const file of files) {
  if (file.chunk_count === 0 || file.processing_status === 'pending') {
    console.log(`Triggering chunks for: ${file.title}`);

    try {
      const { data, error } = await supabase.functions.invoke('generate-chunks-stream', {
        body: {
          knowledgeFileId: file.id,
          forceRegenerate: false
        }
      });

      if (error) {
        console.error(`Error for ${file.title}:`, error);
      } else {
        console.log(`✅ Started chunk generation for: ${file.title}`);
      }
    } catch (err) {
      console.error(`Failed to trigger chunks for ${file.title}:`, err);
    }

    // Small delay to avoid rate limits
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
}

console.log('Done!');
```

## Solution 3: Via the UI (Easiest)

The app should have a "Regenerate Chunks" button on the knowledge file management page. If you're on the Knowledge Files view:

1. Find the files without chunks
2. Click the "Regenerate Chunks" or "Generate Chunks" button
3. The edge function will process them automatically

## Expected Results

After triggering chunk generation, you should see:

1. **In the database:**
   - `knowledge_files.processing_status` changes to `'processing'` then `'completed'`
   - `knowledge_files.chunk_count` updates to the actual number of chunks
   - New rows appear in `knowledge_chunks` table

2. **In the edge function logs:**
   - Progress updates: analyzing → chunking → generating_embeddings → complete
   - Each chunk has both full (3072-dim) and small (1024-dim) embeddings

3. **In the app:**
   - Files show the correct chunk count
   - RAG search should work with the knowledge base

## Troubleshooting

If chunk generation fails:

1. **Check the logs:** Look for errors in the Supabase Dashboard → Edge Functions → generate-chunks-stream
2. **Verify API keys:** Make sure `GEMINI_API_KEY` is set in Supabase secrets
3. **Check file status:** Ensure files have content (not empty)
4. **Network issues:** Check if the edge function is accessible

## Database Query to Check Status

```sql
SELECT
  id,
  title,
  processing_status,
  chunk_count,
  created_at
FROM knowledge_files
ORDER BY created_at DESC;
```

## Force Regenerate Existing Chunks

If you need to regenerate chunks that already exist:

```javascript
const { data, error } = await supabase.functions.invoke('generate-chunks-stream', {
  body: {
    knowledgeFileId: 'YOUR_FILE_ID',
    forceRegenerate: true  // This will delete and recreate chunks
  }
});
```


