'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { supabase } from '@/lib/supabase';
import type { SosAlert } from '@/lib/types';

const statusBadgeClass: Record<SosAlert['status'], string> = {
  active: 'bg-red-600 hover:bg-red-600',
  dispatched: 'bg-yellow-500 text-black hover:bg-yellow-500',
  resolved: 'bg-green-600 hover:bg-green-600',
};

function formatTimestamp(createdAt: string) {
  return new Date(createdAt).toLocaleString();
}

function playAlertSound() {
  const url = process.env.NEXT_PUBLIC_ALERT_SOUND_URL;
  if (!url) return;
  const audio = new Audio(url);
  audio.play().catch(() => {});
}

export default function ResponderPage() {
  const [alerts, setAlerts] = useState<SosAlert[]>([]);

  useEffect(() => {
    async function fetchActiveAlerts() {
      const { data } = await supabase
        .from('sos_alerts')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (data) {
        setAlerts(data as SosAlert[]);
      }
    }

    fetchActiveAlerts();

    const channel = supabase
      .channel('sos_alerts_channel')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'sos_alerts' },
        (payload) => {
          const newAlert = payload.new as SosAlert;
          setAlerts((prev) => [newAlert, ...prev]);
          playAlertSound();
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'sos_alerts' },
        (payload) => {
          const updated = payload.new as SosAlert;
          setAlerts((prev) =>
            prev.map((alert) => (alert.id === updated.id ? updated : alert))
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function updateStatus(
    alertId: string,
    status: SosAlert['status']
  ) {
    await supabase.from('sos_alerts').update({ status }).eq('id', alertId);
  }

  return (
    <main className="min-h-screen bg-zinc-100 px-4 py-6">
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
        <h1 className="text-2xl font-bold">Responder Dashboard</h1>

        {alerts.length === 0 && (
          <Card>
            <CardContent className="py-6 text-center text-muted-foreground">
              No active SOS alerts. Waiting for incoming signals...
            </CardContent>
          </Card>
        )}

        {alerts.map((alert) => (
          <Card key={alert.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <CardTitle className="text-base">SOS Alert</CardTitle>
              <Badge className={statusBadgeClass[alert.status]}>
                {alert.status}
              </Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p>
                <span className="font-medium">Latitude:</span> {alert.latitude}
              </p>
              <p>
                <span className="font-medium">Longitude:</span>{' '}
                {alert.longitude}
              </p>
              <p>
                <span className="font-medium">Time:</span>{' '}
                {formatTimestamp(alert.created_at)}
              </p>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button variant="outline" className="w-full" />}
                >
                  Update Status
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56">
                  <DropdownMenuItem
                    onClick={() => updateStatus(alert.id, 'dispatched')}
                  >
                    Mark as Dispatched
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => updateStatus(alert.id, 'resolved')}
                  >
                    Mark as Resolved
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => updateStatus(alert.id, 'active')}
                  >
                    Reset to Active
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardContent>
          </Card>
        ))}
      </div>
    </main>
  );
}
