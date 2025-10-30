# Supabase JavaScript Client Reference

## Package: @supabase/supabase-js v2

### Database Operations

#### Insert

```typescript
const { data, error } = await supabase
  .from('table_name')
  .insert({
    column1: 'value1',
    column2: 'value2'
  })
  .select()  // Return inserted row
  .single(); // Return single row instead of array

if (error) {
  console.error('Insert error:', error.message);
  throw error;
}
```

#### Select

```typescript
const { data, error } = await supabase
  .from('table_name')
  .select('*')  // or specific columns: 'id, name, email'
  .eq('id', userId)
  .single();  // Returns single object instead of array

// Multiple conditions
const { data, error } = await supabase
  .from('table_name')
  .select('*')
  .eq('status', 'active')
  .order('created_at', { ascending: false })
  .limit(10);
```

#### Update

```typescript
const { data, error } = await supabase
  .from('table_name')
  .update({
    column1: 'new_value',
    updated_at: new Date().toISOString()
  })
  .eq('id', recordId)
  .select()
  .single();
```

#### Delete

```typescript
const { error } = await supabase
  .from('table_name')
  .delete()
  .eq('id', recordId);
```

### JSONB Columns

#### Storing JSON Data

```typescript
// JSON data is automatically serialized
const { data, error } = await supabase
  .from('sessions')
  .insert({
    user_id: userId,
    conversation_history: JSON.stringify(messages), // Explicitly stringify
    captured_data: data  // Or let Supabase handle it
  });
```

#### Querying JSONB

```typescript
// Parse JSON from database
const { data, error } = await supabase
  .from('sessions')
  .select('*')
  .eq('id', sessionId)
  .single();

if (data) {
  // Parse if stored as string
  const history = typeof data.conversation_history === 'string'
    ? JSON.parse(data.conversation_history)
    : data.conversation_history;
}
```

### Error Handling

```typescript
const { data, error } = await supabase
  .from('table_name')
  .select('*')
  .eq('id', id)
  .single();

if (error) {
  // Error codes
  if (error.code === 'PGRST116') {
    // Not found
    return null;
  } else if (error.code === '23505') {
    // Unique violation
    throw new Error('Record already exists');
  } else if (error.code === '23503') {
    // Foreign key violation
    throw new Error('Referenced record does not exist');
  } else {
    throw new Error(`Database error: ${error.message}`);
  }
}
```

### Common Error Codes

- `PGRST116` - Not found (404)
- `23505` - Unique constraint violation
- `23503` - Foreign key constraint violation
- `23502` - Not null violation
- `42P01` - Undefined table
- `42703` - Undefined column

### Type Safety

```typescript
// Define database types
interface Database {
  public: {
    Tables: {
      sessions: {
        Row: {
          id: string;
          user_id: string;
          status: string;
          conversation_history: any; // or specific type
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          status: string;
          conversation_history?: any;
          created_at?: string;
        };
        Update: {
          id?: string;
          status?: string;
          conversation_history?: any;
        };
      };
    };
  };
}

// Use with client
const supabase = createClient<Database>(url, key);

// Now you get type safety
const { data } = await supabase
  .from('sessions')
  .select('*')
  .single();
// data is typed as Database['public']['Tables']['sessions']['Row']
```

### Date Handling

```typescript
// Inserting dates
const { data, error } = await supabase
  .from('table_name')
  .insert({
    created_at: new Date().toISOString(),
    timeout_at: new Date(Date.now() + 10 * 60 * 1000).toISOString()
  });

// Reading dates
const { data } = await supabase
  .from('table_name')
  .select('created_at')
  .single();

if (data) {
  const date = new Date(data.created_at); // Convert to Date object
}
```

### RPC (Remote Procedure Calls)

```typescript
// Call a Postgres function
const { data, error } = await supabase
  .rpc('function_name', {
    param1: value1,
    param2: value2
  });
```

### Best Practices

1. **Always check for errors**: Never assume success
2. **Use .single() for single records**: Clearer than accessing `data[0]`
3. **Type your data**: Use TypeScript interfaces
4. **Parse JSONB carefully**: Check type before parsing
5. **Handle null returns**: Check if `data` exists before using
6. **Use transactions**: For multi-step operations
7. **Limit queries**: Use `.limit()` to prevent large data transfers
8. **Index properly**: Ensure database has proper indexes for queries

### Transaction Pattern

```typescript
// Multi-step operation with rollback on error
try {
  // Step 1
  const { data: project, error: projectError } = await supabase
    .from('projects')
    .insert({ name: 'Project' })
    .select()
    .single();

  if (projectError) throw projectError;

  // Step 2 - depends on step 1
  const { error: fileError } = await supabase
    .from('files')
    .insert({ project_id: project.id, content: 'Content' });

  if (fileError) {
    // Rollback step 1
    await supabase.from('projects').delete().eq('id', project.id);
    throw fileError;
  }
} catch (error) {
  console.error('Transaction failed:', error);
  throw error;
}
```

### Connection Management

```typescript
// Single client instance
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl!, supabaseKey!);
```

### Realtime Subscriptions

```typescript
// Subscribe to changes
const channel = supabase
  .channel('table-changes')
  .on(
    'postgres_changes',
    {
      event: '*', // INSERT, UPDATE, DELETE, or *
      schema: 'public',
      table: 'table_name',
      filter: 'user_id=eq.userId'
    },
    (payload) => {
      console.log('Change received!', payload);
    }
  )
  .subscribe();

// Cleanup
channel.unsubscribe();
```







