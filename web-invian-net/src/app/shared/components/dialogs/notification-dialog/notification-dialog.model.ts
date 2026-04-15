import { Person } from '@shared/models/person.model';

export interface NotificationData {
    emails?: string[] | null;
    persons?: Person[] | null;
    subject?: string | null;
    message?: string | null;
}
