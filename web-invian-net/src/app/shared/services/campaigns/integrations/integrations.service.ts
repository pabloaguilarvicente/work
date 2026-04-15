import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import {
    CampaignIntegration,
    CampaignIntegrationDTO,
} from '@shared/services/campaigns/integrations/integrations.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CampaignsIntegrationsService {
    constructor(private http: HttpClient) {}

    getAll(params: QueryParams): Observable<ResponseI<CampaignIntegration[]>> {
        const endpoint = `campaigns/integrations${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<CampaignIntegration[]>>(endpoint);
    }

    create(body: Partial<CampaignIntegrationDTO>): Observable<ResponseI<CampaignIntegration>> {
        const endpoint = `campaigns/integrations`;
        return this.http.post<ResponseI<CampaignIntegration>>(endpoint, body);
    }

    update(id: number, body: Partial<CampaignIntegrationDTO>): Observable<ResponseI<CampaignIntegration>> {
        const endpoint = `campaigns/integrations/${id}`;
        return this.http.put<ResponseI<CampaignIntegration>>(endpoint, body);
    }
}
