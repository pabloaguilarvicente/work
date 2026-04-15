import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { FacesGrouped } from '@modules/admin/apps/pop/work-orders/work-orders-creation/faces-tab/grouped-list/faces-grouped.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PopFacesGroupedService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    get(params?: QueryParams): Observable<ResponseI<FacesGrouped[]>> {
        const endpoint = `pop/v2/custom/campaigns/faces/grouped${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<FacesGrouped[]>>(endpoint);
    }
}
