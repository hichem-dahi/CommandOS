# Setup Instructions for CommandOS

## Prerequisites

This project requires Node.js and npm to be installed. If you don't have them installed, follow these steps:

### Installing Node.js

1. **Download Node.js:**
   - Visit https://nodejs.org/
   - Download the LTS (Long Term Support) version for Windows
   - Run the installer

2. **Verify Installation:**
   After installation, open a new PowerShell/Command Prompt window and run:
   ```powershell
   node --version
   npm --version
   ```

3. **If Node.js is installed but not in PATH:**
   - Restart your terminal/IDE after installation
   - Or manually add Node.js to your PATH environment variable

## Installation Steps

Once Node.js is installed:

1. **Navigate to the project directory:**
   ```powershell
   cd "C:\Users\Admin\Documents\CommandOS"
   ```

2. **Install dependencies:**
   ```powershell
   npm install
   ```

   This will install all required packages including:
   - PouchDB and PouchDB Find
   - Vue 3 and related dependencies
   - Vite and build tools
   - All other project dependencies

3. **Set up environment variables:**
   
   Create a `.env` file in the project root with:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   VITE_COUCHDB_URL=http://localhost:5984
   VITE_COUCHDB_USER=your_couchdb_username
   VITE_COUCHDB_PASS=your_couchdb_password
   ```

4. **Run the development server:**
   ```powershell
   npm run dev
   ```

   The application will be available at `http://localhost:5173`

## Alternative: Using nvm (Node Version Manager)

If you prefer using a version manager:

1. **Install nvm-windows:**
   - Download from: https://github.com/coreybutler/nvm-windows/releases
   - Install the latest release

2. **Install Node.js via nvm:**
   ```powershell
   nvm install lts
   nvm use lts
   ```

3. **Then proceed with the installation steps above**

## Troubleshooting

### "npm is not recognized"
- Make sure Node.js is installed
- Restart your terminal/IDE
- Check if Node.js is in your PATH: `$env:PATH`

### "Port 5173 already in use"
- Change the port in `vite.config.ts` or kill the process using port 5173

### PouchDB/CouchDB connection errors
- Make sure CouchDB is running
- Verify environment variables are set correctly
- Check CouchDB credentials

## Next Steps After Installation

1. Set up your CouchDB server
2. Configure the environment variables
3. Update remaining composables (see MIGRATION_GUIDE.md)
4. Test the application

