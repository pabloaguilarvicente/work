import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Notification, NotificationUpdate } from '@shared/services/notifications/notifications.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class NotificationsService {
    private _notificationRefresh = signal<void>(void 0, { equal: () => false });

    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    public get notificationRefresh() {
        return this._notificationRefresh.asReadonly();
    }

    public setNotificationRefresh(): void {
        this._notificationRefresh.update(() => void 0);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    get(params?: QueryParams): Observable<PaginatedResponse<Notification[]>> {
        const endpoint = `notifications/users${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Notification[]>>(endpoint);
    }

    update(data: NotificationUpdate): Observable<ResponseI<Notification[]>> {
        const endpoint = 'notifications/users';
        return this.http.put<ResponseI<Notification[]>>(endpoint, data);
    }
}
