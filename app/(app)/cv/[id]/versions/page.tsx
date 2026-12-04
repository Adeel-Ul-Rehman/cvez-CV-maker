'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Spinner } from '@/components/ui/spinner';

export default function DeprecatedVersionsRedirectPage() {
  const params = useParams();
  const router = useRouter();
  const cvId = params.id as string;

  useEffect(() => {
    router.replace(`/cv/${cvId}/editor`);
  }, [cvId, router]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Spinner size="lg" className="text-primary-600" />
    </div>
  );
}
