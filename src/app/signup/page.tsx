import { redirect } from 'next/navigation';

// Sign-up lives on /login as its default mode (the form creates the
// workspace and the owner account). This route gives /signup a real
// address that lands people on that form.
export default function SignupPage() {
  redirect('/login');
}
