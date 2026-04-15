import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DashboardGeneralValue } from '@modules/admin/dashboard/general/general.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class DashboardGeneralService {
    constructor(private http: HttpClient) {}

    getDashboardCampaignsSales(params?: QueryParams): Observable<ResponseI<DashboardGeneralValue[]>> {
        const endpoint = `dashboard/campaigns/sales${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<DashboardGeneralValue[]>>(endpoint);
    }

    getDashboardFacesSales(params?: QueryParams): Observable<ResponseI<DashboardGeneralValue[]>> {
        const endpoint = `dashboard/faces/sales${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<DashboardGeneralValue[]>>(endpoint);
    }
}
