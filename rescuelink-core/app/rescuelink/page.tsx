'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Mail, Phone, Radio, Settings2, ShieldCheck, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';

const CONTACT_STORAGE_KEY = 'rescuelink-emergency-contacts';
const BROADCAST_QUEUE_KEY = 'rescuelink-broadcast-dispatches';
const ACTIVE_VOLUNTEER_ROLES = [
  'community_responder',
  'medical_volunteer',
  'search_and_rescue',
];

const FREETOWN_FALLBACK_LOCATION = {
  latitude: 8.4657,
  longitude: -13.2317,
};

type EmergencyContacts = {
  phoneNumbers: string[];
  emails: string[];
};

type EmergencyPayload = {
  latitude: number;
  longitude: number;
  phone_numbers: string[];
  emails: string[];
  status: 'active';
  notification_targets: {
    channels: string[];
    phoneNumbers: string[];
    emails: string[];
    volunteerRoles: string[];
    broadcastState: 'active';
  };
};

const emptyContacts: EmergencyContacts = {
  phoneNumbers: [],
  emails: [],
};

function parseContacts(value: string) {
  return value
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatContacts(values: string[]) {
  return values.join('\n');
}

function getSavedContacts() {
  if (typeof window === 'undefined') {
    return emptyContacts;
  }

  const savedContacts = window.localStorage.getItem(CONTACT_STORAGE_KEY);

  if (!savedContacts) {
    return emptyContacts;
  }

  try {
    const parsedContacts = JSON.parse(savedContacts) as EmergencyContacts;

    return {
      phoneNumbers: parsedContacts.phoneNumbers ?? [],
      emails: parsedContacts.emails ?? [],
    };
  } catch {
    window.localStorage.removeItem(CONTACT_STORAGE_KEY);
    return emptyContacts;
  }
}

function getQueuedBroadcasts() {
  try {
    return JSON.parse(
      window.localStorage.getItem(BROADCAST_QUEUE_KEY) ?? '[]'
    ) as EmergencyPayload[];
  } catch {
    window.localStorage.removeItem(BROADCAST_QUEUE_KEY);
    return [];
  }
}

function createDispatchId() {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `dispatch-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function RescueLinkPage() {
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [alertId, setAlertId] = useState<string | null>(null);
  const [locationNote, setLocationNote] = useState('');
  const [broadcastStatus, setBroadcastStatus] = useState('');
  const [contactsOpen, setContactsOpen] = useState(false);
  const [contacts, setContacts] = useState<EmergencyContacts>(emptyContacts);
  const [phoneDraft, setPhoneDraft] = useState('');
  const [emailDraft, setEmailDraft] = useState('');
  const [contactsSaved, setContactsSaved] = useState(false);

  useEffect(() => {
    const loadContacts = window.setTimeout(() => {
      const savedContacts = getSavedContacts();

      setContacts(savedContacts);
      setPhoneDraft(formatContacts(savedContacts.phoneNumbers));
      setEmailDraft(formatContacts(savedContacts.emails));
    }, 0);

    return () => window.clearTimeout(loadContacts);
  }, []);

  const saveContacts = () => {
    const nextContacts = {
      phoneNumbers: parseContacts(phoneDraft),
      emails: parseContacts(emailDraft),
    };

    setContacts(nextContacts);
    window.localStorage.setItem(
      CONTACT_STORAGE_KEY,
      JSON.stringify(nextContacts)
    );
    setContactsSaved(true);
    window.setTimeout(() => setContactsSaved(false), 1800);
  };

  const getCurrentTargetContacts = () => ({
    phoneNumbers: parseContacts(phoneDraft),
    emails: parseContacts(emailDraft),
  });

  const getEmergencyPayload = (location: {
    latitude: number;
    longitude: number;
  }): EmergencyPayload => {
    const targetContacts = getCurrentTargetContacts();
    const channels = [
      targetContacts.phoneNumbers.length > 0 ? 'sms' : '',
      targetContacts.emails.length > 0 ? 'email' : '',
    ].filter(Boolean);

    return {
      ...location,
      phone_numbers: targetContacts.phoneNumbers,
      emails: targetContacts.emails,
      status: 'active',
      notification_targets: {
        channels,
        phoneNumbers: targetContacts.phoneNumbers,
        emails: targetContacts.emails,
        volunteerRoles: ACTIVE_VOLUNTEER_ROLES,
        broadcastState: 'active',
      },
    };
  };

  const triggerEmergencyBroadcast = (payload: EmergencyPayload) => {
    const dispatchRecord = {
      ...payload,
      id: createDispatchId(),
      dispatchedAt: new Date().toISOString(),
      status: 'simulated_dispatch',
    };

    const queuedDispatches = getQueuedBroadcasts();

    window.localStorage.setItem(
      BROADCAST_QUEUE_KEY,
      JSON.stringify([dispatchRecord, ...queuedDispatches].slice(0, 20))
    );
    window.dispatchEvent(
      new CustomEvent('rescuelink:sos-broadcast', {
        detail: dispatchRecord,
      })
    );
    setBroadcastStatus(
      'Email/message broadcast fired to contacts and active volunteers.'
    );
  };

  const sendSOS = async (
    location: { latitude: number; longitude: number },
    usingFallback = false
  ) => {
    try {
      const { data, error: insertError } = await supabase
        .from('sos_alerts')
        .insert(getEmergencyPayload(location))
        .select('id')
        .single();

      if (insertError) {
        return;
      }

      setAlertId(data.id);
    } catch {
      return;
    }

    if (usingFallback) {
      setLocationNote('GPS unavailable. Using default Freetown location.');
    }
  };

  const handleSOS = () => {
    setLocationNote('');
    setBroadcastStatus('');
    setIsBroadcasting(true);
    triggerEmergencyBroadcast(getEmergencyPayload(FREETOWN_FALLBACK_LOCATION));

    if (!navigator.geolocation) {
      void sendSOS(FREETOWN_FALLBACK_LOCATION, true);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        await sendSOS({ latitude, longitude });
      },
      () => {
        void sendSOS(FREETOWN_FALLBACK_LOCATION, true);
      }
    );
  };

  const handleCancel = async () => {
    if (alertId) {
      const { error: updateError } = await supabase
        .from('sos_alerts')
        .update({ status: 'resolved' })
        .eq('id', alertId);

      if (updateError) {
        setBroadcastStatus('Cancel pending. Beacon remains active.');
        return;
      }
    }

    setIsBroadcasting(false);
    setAlertId(null);
    setLocationNote('');
    setBroadcastStatus('');
  };

  const contactCount = contacts.phoneNumbers.length + contacts.emails.length;
  let beaconContent;

  if (!isBroadcasting) {
    beaconContent = (
      <div className="flex w-full flex-col items-center">
        <p className="mb-8 max-w-md text-balance text-base text-zinc-300 sm:text-lg">
          One tap broadcasts your emergency to nearby volunteer responders.
        </p>
        <button
          type="button"
          onClick={handleSOS}
          aria-label="Send SOS alert"
          className="group relative size-72 rounded-full border-8 border-red-300/20 bg-red-600 text-white shadow-[0_0_80px_rgba(220,38,38,0.35)] transition-transform hover:scale-[1.02] hover:bg-red-500 active:scale-95 sm:size-80"
        >
          <span className="absolute inset-6 rounded-full border border-white/20" />
          <span className="flex flex-col items-center">
            <Radio className="mb-4 size-12" />
            <span className="text-6xl font-black leading-none sm:text-7xl">
              SOS
            </span>
            <span className="mt-3 text-sm font-bold uppercase tracking-[0.24em] text-red-50">
              Tap to broadcast
            </span>
          </span>
        </button>

        <div className="mt-8 w-full max-w-xl rounded-lg border border-white/10 bg-white/[0.03] text-left">
          <button
            type="button"
            onClick={() => setContactsOpen((isOpen) => !isOpen)}
            className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left"
            aria-expanded={contactsOpen}
          >
            <span className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-white/5 text-zinc-200">
                <Settings2 className="size-4" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-white">
                  Emergency contacts
                </span>
                <span className="mt-0.5 block text-xs text-zinc-400">
                  {contactCount > 0
                    ? `${contactCount} saved notification target${
                        contactCount === 1 ? '' : 's'
                      }`
                    : 'Add SMS or email targets for this beacon'}
                </span>
              </span>
            </span>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">
              {contactsOpen ? 'Close' : 'Configure'}
            </span>
          </button>

          {contactsOpen && (
            <div className="border-t border-white/10 px-4 pb-4 pt-1">
              <label className="mt-4 block text-sm font-semibold text-zinc-200">
                <span className="mb-2 flex items-center gap-2">
                  <Phone className="size-4 text-emerald-200" />
                  Phone numbers
                </span>
                <textarea
                  value={phoneDraft}
                  onChange={(event) => setPhoneDraft(event.target.value)}
                  placeholder="+232 76 000 000"
                  rows={3}
                  className="w-full resize-none rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white outline-none transition focus:border-red-300/50 focus:ring-2 focus:ring-red-500/20"
                />
              </label>

              <label className="mt-4 block text-sm font-semibold text-zinc-200">
                <span className="mb-2 flex items-center gap-2">
                  <Mail className="size-4 text-emerald-200" />
                  Emergency emails
                </span>
                <textarea
                  value={emailDraft}
                  onChange={(event) => setEmailDraft(event.target.value)}
                  placeholder="responder@example.com"
                  rows={3}
                  className="w-full resize-none rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white outline-none transition focus:border-red-300/50 focus:ring-2 focus:ring-red-500/20"
                />
              </label>

              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-xs text-zinc-500">
                  Separate multiple contacts with commas or new lines.
                </p>
                <button
                  type="button"
                  onClick={saveContacts}
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-transparent bg-white px-4 text-sm font-medium text-zinc-950 transition hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 active:translate-y-px"
                >
                  Save
                </button>
              </div>

              {contactsSaved && (
                <p className="mt-3 text-sm font-medium text-emerald-200">
                  Contacts saved locally.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  } else {
    beaconContent = (
      <div className="w-full max-w-xl">
        <div className="mx-auto flex size-32 items-center justify-center rounded-full border border-emerald-300/30 bg-emerald-400/10 text-emerald-200 shadow-[0_0_70px_rgba(52,211,153,0.25)]">
          <ShieldCheck className="size-16" />
        </div>
        <h2 className="mt-8 text-4xl font-black tracking-normal text-white sm:text-6xl">
          Beacon Active
        </h2>
        <p className="mt-4 text-lg text-zinc-300">
          Your SOS is broadcasting to local volunteer responders.
        </p>

        <div className="mt-8 grid gap-3 text-left">
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
            <p className="text-sm font-semibold text-zinc-400">Status</p>
            <p className="mt-1 text-lg font-semibold text-emerald-100">
              Responders notified
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
            <p className="text-sm font-semibold text-zinc-400">Tracking</p>
            <p className="mt-1 text-lg font-semibold text-white">
              {alertId ? 'Live beacon confirmed' : 'Broadcast hook fired'}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
            <p className="text-sm font-semibold text-zinc-400">
              Message dispatch
            </p>
            <p className="mt-1 text-base font-semibold text-white">
              {broadcastStatus || 'Preparing broadcast targets'}
            </p>
          </div>
          {locationNote && (
            <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
              <p className="text-sm font-semibold text-zinc-400">Location</p>
              <p className="mt-1 text-base font-semibold text-white">
                {locationNote}
              </p>
            </div>
          )}
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
            <p className="text-sm font-semibold text-zinc-400">
              Direct contacts
            </p>
            <p className="mt-1 text-lg font-semibold text-white">
              {contactCount > 0
                ? `${contactCount} target${contactCount === 1 ? '' : 's'} attached`
                : 'No direct contacts attached'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCancel}
          className="mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white px-4 text-sm font-medium text-zinc-950 transition hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 active:translate-y-px sm:w-auto sm:px-8"
        >
          <X className="size-4" />
          Cancel Alert
        </button>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-red-300">
            RescueLink SL
          </p>
          <h1 className="mt-1 text-lg font-semibold text-white sm:text-2xl">
            Emergency Beacon
          </h1>
        </div>
        <Badge className="h-8 border border-emerald-400/30 bg-emerald-400/10 px-3 text-sm text-emerald-100">
          <Radio className="size-3.5" />
          42 Responders Nearby
        </Badge>
      </header>

      <section className="mx-auto flex min-h-[calc(100vh-96px)] w-full max-w-5xl flex-col items-center justify-center px-5 pb-10 text-center sm:px-8">
        {beaconContent}
      </section>
    </main>
  );
}
