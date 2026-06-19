export type SosAlert = {
  id: string;
  latitude: number;
  longitude: number;
  status: 'active' | 'dispatched' | 'resolved';
  created_at: string;
};
