import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import AdminClient from './AdminClient.js';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await auth();
  if (!session || !session.user || session.user.role !== 'ADMIN') {
    redirect('/login');
  }

  return <AdminClient adminEmail={session.user.email} />;
}
