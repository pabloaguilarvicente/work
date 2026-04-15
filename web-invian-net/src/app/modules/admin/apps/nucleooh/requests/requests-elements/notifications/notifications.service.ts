import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    NucleoohNotification,
    NucleoohNotificationRequest,
} from '@modules/admin/apps/nucleooh/requests/requests-elements/notifications/notifications.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class NucleoohNotificationsService {
    constructor(private http: HttpClient) {}

    getNucleoohNotifications(params?: QueryParams): Observable<PaginatedResponse<NucleoohNotification[]>> {
        const endpoint = `nucleooh/notifications${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<NucleoohNotification[]>>(endpoint);
    }

    updateNucleoohNotification(data: NucleoohNotificationRequest): Observable<ResponseI<NucleoohNotification>> {
        const endpoint = 'nucleooh/notifications';
        return this.http.put<ResponseI<NucleoohNotification>>(endpoint, data);
    }
}
