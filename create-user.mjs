import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://xmihfqmgczbkjdvupmwc.supabase.co'
const supabaseKey = 'sb_publishable_eRLBaRe3gZuNyNK8v84sTA_VAoNhr6H'
const supabase = createClient(supabaseUrl, supabaseKey)

async function signUpNewUser() {
  const { data, error } = await supabase.auth.signUp({
    email: 'admin@gmail.com',
    password: 'Admin@SylhetPetCare2026!',
  })
  if (error) {
    console.error('Error signing up:', error.message)
  } else {
    console.log('Success! User signed up:', data.user?.email)
    console.log('If email confirmation is required, you may need to check your email or disable it in Supabase dashboard.')
  }
}

signUpNewUser()
