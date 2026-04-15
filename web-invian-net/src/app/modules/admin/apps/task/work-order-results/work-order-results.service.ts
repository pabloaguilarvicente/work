/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    BreaksGroup,
    WorkOrdersGroup,
} from '@modules/admin/apps/task/work-order-results/groups-results/groups-results.model';
import {
    BreaksUser,
    WorkOrdersUser,
} from '@modules/admin/apps/task/work-order-results/user-results/user-results.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WorkOrderResultsService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    private _resultsFilters = new BehaviorSubject<any>(null);

    get resultsFilters(): Observable<any> {
        return this._resultsFilters.asObservable();
    }

    set resultsFilters(filters: any) {
        const currentFilters = { ...this._resultsFilters.getValue(), ...filters };
        this._resultsFilters.next(currentFilters);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    getTaskActivities(params?: QueryParams): Observable<PaginatedResponse> {
        const endpoint = `task/custom/workorders/tasks/activities${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse>(endpoint);
    }

    getBreaksUsers(params?: QueryParams): Observable<ResponseI<BreaksUser[]>> {
        const endpoint = `task/custom/categories/breaks/users/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<BreaksUser[]>>(endpoint);
    }

    getWorkOrdersUsers(params?: QueryParams): Observable<ResponseI<WorkOrdersUser[]>> {
        const endpoint = `task/custom/categories/workorders/users/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<WorkOrdersUser[]>>(endpoint);
    }

    getBreaksGroups(params?: QueryParams): Observable<ResponseI<BreaksGroup[]>> {
        const endpoint = `task/custom/categories/breaks/groups/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<BreaksGroup[]>>(endpoint);
    }

    getWorkOrdersGroups(params?: QueryParams): Observable<ResponseI<WorkOrdersGroup[]>> {
        const endpoint = `task/custom/categories/workorders/groups/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<WorkOrdersGroup[]>>(endpoint);
    }
}
