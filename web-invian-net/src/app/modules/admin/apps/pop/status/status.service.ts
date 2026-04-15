import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { PopLicence } from '@modules/admin/apps/pop/settings/licences/licences.model';
import { PopStatusCount } from '@modules/admin/apps/pop/status/pop-status.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class StatusService {
    constructor(private http: HttpClient) {}

    getPopStatus(params?: QueryParams): Observable<PaginatedResponse<PopLicence[]>> {
        const endpoint = `pop/v2/licences${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<PopLicence[]>>(endpoint);
    }

    getPopStatusDetails(id: number, params?: QueryParams): Observable<ResponseI<PopLicence>> {
        const endpoint = `pop/v2/licences/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<PopLicence>>(endpoint);
    }

    statusCount(params?: QueryParams): Observable<ResponseI<PopStatusCount>> {
        const endpoint = `pop/v2/licences/status/count${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<PopStatusCount>>(endpoint);
    }
}
