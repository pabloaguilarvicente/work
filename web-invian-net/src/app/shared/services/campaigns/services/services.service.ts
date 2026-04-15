import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { CampaignServiceStatusCount, TaskCampaignRequest } from '@shared/services/campaigns/services/services.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CampaignsServicesService {
    constructor(private http: HttpClient) {}

    getAll(params: QueryParams): Observable<ResponseI<TaskCampaignRequest[]>> {
        const endpoint = `campaigns/services${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<TaskCampaignRequest[]>>(endpoint);
    }

    getStatusCount(params: QueryParams): Observable<ResponseI<CampaignServiceStatusCount[]>> {
        const endpoint = `campaigns/services/status${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<CampaignServiceStatusCount[]>>(endpoint);
    }

    editCampaignRequest(id: number, body: Partial<TaskCampaignRequest>): Observable<ResponseI<TaskCampaignRequest>> {
        const endpoint = `campaigns/services/${id}`;
        return this.http.put<ResponseI<TaskCampaignRequest>>(endpoint, body);
    }
}
