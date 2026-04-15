/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { WorkOrder } from '@modules/admin/apps/task/work-orders/work-orders.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WorkOrdersService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getWorkOrders(params?: QueryParams): Observable<PaginatedResponse<WorkOrder[]>> {
        const endpoint = `task/workorders${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<WorkOrder[]>>(endpoint);
    }

    getWorkOrder(id: number, params?: QueryParams): Observable<ResponseI<WorkOrder>> {
        const endpoint = `task/workorders/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<WorkOrder>>(endpoint);
    }

    addWorkOrder(data: any): Observable<ResponseI<WorkOrder>> {
        const endpoint = 'task/workorders';
        return this.http.post<ResponseI<WorkOrder>>(endpoint, data);
    }

    editWorkOrder(data: any, id: number): Observable<ResponseI<WorkOrder>> {
        const endpoint = `task/workorders/${id}`;
        return this.http.put<ResponseI<WorkOrder>>(endpoint, data);
    }

    deleteWorkOrder(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `task/workorders/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getWorkOrderCampaigns<T = any>(params?: QueryParams): Observable<ResponseI<T[]>> {
        const endpoint = `task/workorders/campaigns${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<T[]>>(endpoint);
    }

    getCustomWorkOrders(params?: QueryParams): Observable<PaginatedResponse<WorkOrder[]>> {
        const endpoint = `task/custom/workorders${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<WorkOrder[]>>(endpoint);
    }
}
