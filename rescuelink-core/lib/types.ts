export type SosAlert = {
  id: string;
  latitude: number;
  longitude: number;
  phone_numbers: string[];
  emails: string[];
  notification_targets: {
    channels: string[];
    phoneNumbers: string[];
    emails: string[];
    volunteerRoles: string[];
  };
  status: 'active' | 'dispatched' | 'resolved';
  created_at: string;
};
