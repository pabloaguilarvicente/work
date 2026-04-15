import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { WorkOrderCampaign } from '@modules/admin/apps/pop/work-orders/work-orders-campaigns/work-orders-campaigns.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WorkOrdersCampaignsService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<WorkOrderCampaign[]>> {
        const endpoint = `pop/v2/workorders/campaigns${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<WorkOrderCampaign[]>>(endpoint);
    }
}
