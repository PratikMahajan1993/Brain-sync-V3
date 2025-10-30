// Clear Database Script - Clean Slate
// Run this in your browser console or as a Node.js script

import { createClient } from '@supabase/supabase-js'

// Initialize Supabase client
const supabaseUrl = 'https://sawgfyqiibabenishnve.supabase.co'
const supabaseKey = 'your-anon-key' // Replace with your actual anon key
const supabase = createClient(supabaseUrl, supabaseKey)

async function clearDatabase() {
  console.log('🧹 Starting database cleanup...')

  try {
    // Delete in order to respect foreign key constraints

    // 1. Delete knowledge chunks first
    console.log('Deleting knowledge chunks...')
    const { error: chunksError } = await supabase
      .from('knowledge_chunks')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000') // Delete all

    if (chunksError) {
      console.error('Error deleting knowledge chunks:', chunksError)
    } else {
      console.log('✅ Knowledge chunks deleted')
    }

    // 2. Delete knowledge files
    console.log('Deleting knowledge files...')
    const { error: filesError } = await supabase
      .from('knowledge_files')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')

    if (filesError) {
      console.error('Error deleting knowledge files:', filesError)
    } else {
      console.log('✅ Knowledge files deleted')
    }

    // 3. Delete AI specialists
    console.log('Deleting AI specialists...')
    const { error: agentsError } = await supabase
      .from('ai_specialists')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')

    if (agentsError) {
      console.error('Error deleting AI specialists:', agentsError)
    } else {
      console.log('✅ AI specialists deleted')
    }

    // 4. Delete project members
    console.log('Deleting project members...')
    const { error: membersError } = await supabase
      .from('project_members')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')

    if (membersError) {
      console.error('Error deleting project members:', membersError)
    } else {
      console.log('✅ Project members deleted')
    }

    // 5. Delete project settings
    console.log('Deleting project settings...')
    const { error: settingsError } = await supabase
      .from('project_settings')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')

    if (settingsError) {
      console.error('Error deleting project settings:', settingsError)
    } else {
      console.log('✅ Project settings deleted')
    }

    // 6. Delete projects
    console.log('Deleting projects...')
    const { error: projectsError } = await supabase
      .from('projects')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')

    if (projectsError) {
      console.error('Error deleting projects:', projectsError)
    } else {
      console.log('✅ Projects deleted')
    }

    // 7. Delete bootstrap sessions
    console.log('Deleting bootstrap sessions...')
    const { error: sessionsError } = await supabase
      .from('project_bootstrap_sessions')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')

    if (sessionsError) {
      console.error('Error deleting bootstrap sessions:', sessionsError)
    } else {
      console.log('✅ Bootstrap sessions deleted')
    }

    // 8. Delete bootstrap session errors
    console.log('Deleting bootstrap session errors...')
    const { error: errorsError } = await supabase
      .from('bootstrap_session_errors')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')

    if (errorsError) {
      console.error('Error deleting bootstrap session errors:', errorsError)
    } else {
      console.log('✅ Bootstrap session errors deleted')
    }

    console.log('🎉 Database cleanup completed successfully!')
    console.log('All project data has been removed. You now have a clean slate.')

  } catch (error) {
    console.error('❌ Error during database cleanup:', error)
  }
}

// Run the cleanup
clearDatabase()

