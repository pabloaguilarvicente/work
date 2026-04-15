import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WorkOrdersRoutesService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getWorkOrdersRoutes(workOrderId: number, params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/workorders/${workOrderId}/routes${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getTaskRoutes(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/routes${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }
}
