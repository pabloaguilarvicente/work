import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { PopWODeleteBulk, PopWorkOrder, PopWOStatusCount } from '@modules/admin/apps/pop/work-orders/work-orders.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PopWorkOrdersService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<PaginatedResponse<PopWorkOrder[]>> {
        const endpoint = `pop/v2/workorders${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<PopWorkOrder[]>>(endpoint);
    }

    get(id: number, params?: QueryParams): Observable<ResponseI<PopWorkOrder>> {
        const endpoint = `pop/v2/workorders/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<PopWorkOrder>>(endpoint);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `pop/v2/workorders/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    deleteBulk(body: PopWODeleteBulk): Observable<ResponseI<boolean>> {
        const endpoint = `pop/v2/workorders/bulk_delete`;
        return this.http.put<ResponseI<boolean>>(endpoint, body);
    }

    statusCount(params?: QueryParams): Observable<ResponseI<PopWOStatusCount[]>> {
        const endpoint = `pop/v2/workorders/status/count${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<PopWOStatusCount[]>>(endpoint);
    }
}
