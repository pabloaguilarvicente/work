import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    NucleoohNotification,
    NucleoohNotificationOpportunity,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/notifications.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class OpportunitiesNotificationsService {
    constructor(private http: HttpClient) {}

    getNucleoohNotifications(params?: QueryParams): Observable<PaginatedResponse<NucleoohNotification[]>> {
        const endpoint = `nucleooh/v2/notifications/users${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<NucleoohNotification[]>>(endpoint);
    }

    updateNucleoohNotification(data: NucleoohNotificationOpportunity): Observable<ResponseI<NucleoohNotification>> {
        const endpoint = 'nucleooh/v2/notifications/users';
        return this.http.put<ResponseI<NucleoohNotification>>(endpoint, data);
    }
}
