import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';
import {
    RequestByCampaignConverted,
    RequestByClosure,
    RequestByCreator,
    RequestByStatus,
    RequestByTimeRange,
    RequestByType,
} from './nucleooh-dashboard.model';

@Injectable({
    providedIn: 'root',
})
export class NucleoohDashboardService {
    constructor(private http: HttpClient) {}

    getRequestByTimeRange(params?: QueryParams): Observable<ResponseI<RequestByTimeRange[]>> {
        const endpoint = `nucleooh/custom/dashboard/requests/periods${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RequestByTimeRange[]>>(endpoint);
    }

    getRequestByCreator(params?: QueryParams): Observable<ResponseI<RequestByCreator[]>> {
        const endpoint = `nucleooh/custom/dashboard/requests/creators${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RequestByCreator[]>>(endpoint);
    }

    getRequestByStatus(params?: QueryParams): Observable<ResponseI<RequestByStatus[]>> {
        const endpoint = `nucleooh/custom/dashboard/requests/status${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RequestByStatus[]>>(endpoint);
    }

    getRequestByType(params?: QueryParams): Observable<ResponseI<RequestByType[]>> {
        const endpoint = `nucleooh/custom/dashboard/requests/types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RequestByType[]>>(endpoint);
    }

    getRequestByClosure(params?: QueryParams): Observable<ResponseI<RequestByClosure[]>> {
        const endpoint = `nucleooh/custom/dashboard/requests/closures${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RequestByClosure[]>>(endpoint);
    }

    getRequestByCampaignConverted(params?: QueryParams): Observable<ResponseI<RequestByCampaignConverted[]>> {
        const endpoint = `nucleooh/custom/dashboard/requests/converted${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RequestByCampaignConverted[]>>(endpoint);
    }
}
