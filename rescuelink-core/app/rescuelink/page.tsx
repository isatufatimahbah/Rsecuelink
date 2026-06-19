'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';

export default function RescueLinkPage() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSOS = () => {
    setError('');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const { error: insertError } = await supabase
          .from('sos_alerts')
          .insert({ latitude, longitude });

        if (insertError) {
          setError('Failed to send SOS. Please try again.');
          return;
        }

        setSent(true);
      },
      () => setError('Location access required to send SOS')
    );
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-black px-4">
      <Button
        onClick={handleSOS}
        disabled={sent}
        className={`w-full max-w-sm rounded-2xl py-10 text-3xl font-bold ${
          sent ? 'bg-gray-600' : 'bg-red-600 hover:bg-red-700'
        } text-white`}
      >
        {sent ? 'SOS SENT — Help is Coming' : 'SOS — TAP TO SEND ALERT'}
      </Button>
      {error && (
        <Badge variant="destructive" className="mt-4">
          {error}
        </Badge>
      )}
    </main>
  );
}
