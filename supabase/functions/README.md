# Supabase Edge Functions

This directory contains Edge Functions for the Hive Attendance System.

## Functions

### `create-user`
Creates new staff accounts without auto-sign-in, keeping the admin logged in.

### `delete-user` 
Deletes staff accounts from both auth and profiles tables.

## TypeScript Errors

The red underlines in the `index.ts` files are **expected** because:

1. **Deno Environment**: These functions run in Deno, not Node.js
2. **Deno Imports**: The imports use Deno-specific URLs
3. **Deno Global**: `Deno.env` is a Deno global, not available in Node.js

## Deployment

To deploy these functions:

```bash
# Deploy all functions
supabase functions deploy

# Or deploy individually
supabase functions deploy create-user
supabase functions deploy delete-user
```

## Usage

These functions are called from the frontend when:
- Admin creates new staff members
- Admin deletes staff members

The functions handle authentication and authorization automatically. 