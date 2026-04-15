import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WorkOrdersCampaignsService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getTaskCampaigns(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/campaigns${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }
}
