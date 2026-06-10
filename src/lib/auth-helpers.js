import { auth } from '@/auth';

export async function isAdmin() {
  const session = await auth();
  if (!session || !session.user || session.user.role !== 'ADMIN') {
    return false;
  }
  return true;
}
