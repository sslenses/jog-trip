'use server';

import { signOut } from '../auth.js';

export async function handleSignOut() {
  await signOut({ redirectTo: '/' });
}
