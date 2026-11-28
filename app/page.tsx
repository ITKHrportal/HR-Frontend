'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useSession } from '@/lib/session';

export default function HomePage() {
  const router = useRouter();
  const { me, loading } = useSession();

  useEffect(() => {
    if (!loading) router.replace(me ? '/dashboard' : '/login');
  }, [loading, me, router]);

  return <p className="boot-note">Loading…</p>;
}
