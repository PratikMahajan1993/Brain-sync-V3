# Generic Supabase MCP Server

A flexible, reusable Model Context Protocol (MCP) server for managing any Supabase project. This server provides comprehensive database management tools that can be used across different projects and applications.

## 🚀 Features

### **Connection & Basic Info**
- `test_connection` - Test database connection
- `get_project_info` - Get basic information about the Supabase project

### **Database Schema Management**
- `list_tables` - List all tables in the database
- `describe_table` - Get detailed information about a specific table
- `list_columns` - List all columns in a table with their details

### **SQL Execution**
- `execute_sql` - Execute SQL query on the database
- `execute_sql_file` - Execute SQL from a file
- `explain_query` - Explain query execution plan

### **Table Management**
- `create_table` - Create a new table with flexible schema
- `drop_table` - Drop a table
- `alter_table` - Alter a table (add/drop/modify columns)

### **Index Management**
- `list_indexes` - List all indexes in the database
- `create_index` - Create an index
- `drop_index` - Drop an index

### **RLS (Row Level Security) Management**
- `list_rls_policies` - List all RLS policies
- `enable_rls` - Enable Row Level Security on a table
- `disable_rls` - Disable Row Level Security on a table
- `create_rls_policy` - Create an RLS policy
- `drop_rls_policy` - Drop an RLS policy

### **Function Management**
- `list_functions` - List all functions in the database
- `create_function` - Create a function
- `drop_function` - Drop a function

### **Data Management**
- `query_data` - Query data from tables
- `insert_data` - Insert data into a table
- `update_data` - Update data in a table
- `delete_data` - Delete data from a table

### **Permissions Management**
- `grant_permissions` - Grant permissions to roles/users
- `revoke_permissions` - Revoke permissions from roles/users

### **Analysis & Monitoring**
- `analyze_table` - Analyze table statistics and performance
- `get_table_size` - Get table size information

## 📋 Prerequisites

- Node.js 18+ with ES modules support
- Supabase project with service role key
- `@modelcontextprotocol/sdk` package
- `@supabase/supabase-js` package

## 🛠️ Installation

1. **Install dependencies:**
   ```bash
   npm install @modelcontextprotocol/sdk @supabase/supabase-js
   ```

2. **Set environment variables:**
   ```bash
   export SUPABASE_URL="your-supabase-url"
   export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
   ```

3. **Configure MCP in `.cursor/mcp.json`:**
   ```json
   {
     "mcpServers": {
       "generic-supabase": {
         "command": "node",
         "args": ["generic-supabase-mcp.js"],
         "env": {
           "SUPABASE_URL": "your-supabase-url",
           "SUPABASE_SERVICE_ROLE_KEY": "your-service-role-key"
         }
       }
     }
   }
   ```

## 🎯 Usage Examples

### **1. Test Connection**
```javascript
// Test if the database connection is working
await mcp.callTool('test_connection', {});
```

### **2. List All Tables**
```javascript
// Get all tables in the public schema
await mcp.callTool('list_tables', { schema: 'public' });
```

### **3. Create a New Table**
```javascript
// Create a users table
await mcp.callTool('create_table', {
  tableName: 'users',
  columns: [
    { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT uuid_generate_v4()' },
    { name: 'email', type: 'TEXT', constraints: 'UNIQUE NOT NULL' },
    { name: 'name', type: 'TEXT', constraints: 'NOT NULL' },
    { name: 'created_at', type: 'TIMESTAMPTZ', defaultValue: 'now()' }
  ],
  ifNotExists: true
});
```

### **4. Create RLS Policy**
```javascript
// Enable RLS and create a policy
await mcp.callTool('enable_rls', { tableName: 'users' });

await mcp.callTool('create_rls_policy', {
  tableName: 'users',
  policyName: 'Users can view own data',
  operation: 'SELECT',
  usingExpression: 'auth.uid() = id'
});
```

### **5. Execute Custom SQL**
```javascript
// Run any SQL query
await mcp.callTool('execute_sql', {
  query: 'SELECT COUNT(*) as user_count FROM users;'
});
```

### **6. Insert Data**
```javascript
// Insert single record
await mcp.callTool('insert_data', {
  tableName: 'users',
  data: {
    email: 'user@example.com',
    name: 'John Doe'
  }
});

// Insert multiple records
await mcp.callTool('insert_data', {
  tableName: 'users',
  dataArray: [
    { email: 'user1@example.com', name: 'User 1' },
    { email: 'user2@example.com', name: 'User 2' }
  ]
});
```

### **7. Create Index**
```javascript
// Create an index on email column
await mcp.callTool('create_index', {
  indexName: 'idx_users_email',
  tableName: 'users',
  columns: ['email'],
  unique: true
});
```

### **8. Create Function**
```javascript
// Create a custom function
await mcp.callTool('create_function', {
  functionName: 'get_user_by_email',
  parameters: 'user_email TEXT',
  returnType: 'TABLE(id UUID, name TEXT, email TEXT)',
  functionBody: `
    SELECT id, name, email
    FROM users
    WHERE email = user_email;
  `
});
```

## 🔧 Advanced Features

### **Flexible Table Creation**
The `create_table` tool supports:
- Custom column types and constraints
- Default values
- Table-level constraints
- Conditional creation (IF NOT EXISTS)

### **Dynamic SQL Execution**
- Execute any SQL query
- Support for complex queries
- Query explanation and analysis
- File-based SQL execution

### **Comprehensive RLS Management**
- Enable/disable RLS on tables
- Create complex policies with USING and WITH CHECK expressions
- Support for all CRUD operations
- Policy replacement and management

### **Data Operations**
- Single and bulk data operations
- Upsert functionality
- Flexible filtering and querying
- Pagination support

## 🎨 Design Principles

### **1. Generic & Reusable**
- Not tied to specific table structures
- Works with any Supabase project
- Schema-agnostic design

### **2. SQL-First Approach**
- Direct SQL execution capabilities
- Flexible query building
- Full PostgreSQL feature support

### **3. Modular Design**
- Separate concerns (tables, policies, indexes)
- Composable operations
- Easy to extend

### **4. Error Handling**
- Comprehensive error reporting
- Graceful failure handling
- Detailed error messages

## 🔒 Security Considerations

- Uses service role key for full database access
- Supports RLS policy management
- Proper permission handling
- SQL injection prevention through parameterized queries

## 🚀 Benefits Over Hardcoded Solutions

1. **Reusability** - Works with any Supabase project
2. **Flexibility** - Not limited to specific table schemas
3. **Maintainability** - Single codebase for all database operations
4. **Extensibility** - Easy to add new features
5. **Scalability** - Can handle complex database operations
6. **Developer Experience** - Consistent API across all operations

## 📚 Use Cases

- **Database Migrations** - Create and modify database schemas
- **Data Management** - Insert, update, delete, and query data
- **Security Setup** - Configure RLS policies and permissions
- **Performance Optimization** - Create indexes and analyze queries
- **Custom Functions** - Create database functions and procedures
- **Monitoring** - Analyze table sizes and query performance

## 🤝 Contributing

This MCP server is designed to be extended. To add new functionality:

1. Add the tool definition to the `tools` array
2. Implement the handler in the `CallToolRequestSchema` handler
3. Add the corresponding method to the class
4. Test thoroughly with different Supabase projects

## 📄 License

This project is part of the Brain Sync application and follows the same licensing terms.
