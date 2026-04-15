/* eslint-disable @typescript-eslint/no-explicit-any */
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { ResponseI } from '@shared/models/response.models';
import { Subscription } from 'rxjs';

/**
 * FormDataUpload
 * @description
 * Interface for the data to be uploaded
 * @property route: string - The service route to upload the data
 * @property formData: FormData[] - The data to be uploaded
 * @property listenerRoute?: string - The route that will wait for the response. By default, is the route that sends the data
 * @property notifyAfterEachObservable?: boolean - If true, the service will notify after each formData is uploaded . By default, is false
 */
export interface FormDataUpload {
    route: string;
    formData: FormData[];
    data?: any[];
    listenerRoute?: string;
    notifyAfterEachObservable?: boolean;
    meta?: Record<string, any>;
}

/**
 * ListenerUpload
 * @description
 * Interface for the listener that will wait for the response of the uploaded data
 * @property subscription: Subscription | null - The subscription to the listener
 * @property isDestroyed: boolean - If true, the component that handle the listener is destroyed
 * @property waitingForUpload: boolean - If true, the component is waiting for the upload response
 * @property route: string - The route that will wait for the response
 */
export interface ListenerUpload {
    subscription: Subscription | null;
    isDestroyed: boolean;
    waitingForUpload: boolean;
    route: string;
}

export interface FilesUploaded {
    id: string;
    filesUpload: FileUpload[];
}

export interface FileUpload {
    id: number;
    name: string;
    lastModified?: number;
    webkitRelativePath?: string | null;
    type: FileTypes | null;
    status: ProcessStatus;
    response?: ResponseI;
    triggerRoute?: string;
    meta?: Record<string, any>;
}

export enum ProcessStatus {
    ERROR = 'error',
    SUCCESS = 'success',
    PENDING = 'pending',
    CANCELLED = 'cancelled',
    FINALIZED = 'finalized',
    ESCALATED = 'escalated',
    PROCESS = 'process',
    OBSERVED = 'observed',
    PUBLISHED = 'published',
    IN_PROCESS = 'in_process',
    CANCELED = 'canceled',

    APPROVED = 'approved',
    REJECTED = 'rejected',
    EXPIRED = 'expired',
    COMPLETED = 'completed',
}
