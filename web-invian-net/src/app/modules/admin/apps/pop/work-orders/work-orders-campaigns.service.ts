/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PopWOCampaignsService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<any[]>> {
        const endpoint = `pop/v2/workorders/campaigns${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<any[]>>(endpoint);
    }
}
