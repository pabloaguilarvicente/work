import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    InstallationStatus,
    LicenceCampaignSummary,
    StatusCount,
} from '@modules/admin/apps/board/installations/installations/installations.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class InstallationsService {
    constructor(private http: HttpClient) {}

    getStatus(params?: QueryParams): Observable<ResponseI<StatusCount[]>> {
        const endpoint = `board/custom/installations/status${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<StatusCount[]>>(endpoint);
    }

    getSummary(params?: QueryParams): Observable<PaginatedResponse<LicenceCampaignSummary[]>> {
        const endpoint = `board/custom/licences/campaigns/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<LicenceCampaignSummary[]>>(endpoint);
    }

    updateInstallation(
        data: Partial<Record<InstallationStatus, undefined>>,
        installation: number
    ): Observable<ResponseI> {
        const endpoint = `board/installations/${installation}`;
        return this.http.put<ResponseI>(endpoint, data);
    }
}
