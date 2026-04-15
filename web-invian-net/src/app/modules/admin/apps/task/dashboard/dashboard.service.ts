import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { DashboardFilters } from '@modules/admin/apps/task/dashboard/dashboard.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { subMonths } from 'date-fns';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class TaskDashboardService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    private _filters = new BehaviorSubject<DashboardFilters>({
        selectedTab: 'overview',
        params: {
            type_licences: 'unit',
            unit_types: null,
            ranges: {
                start: `${Dates.format(subMonths(new Date(), 1), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
                end: `${Dates.format(new Date(), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
            },
        },
    });

    get filters$(): Observable<DashboardFilters> {
        return this._filters.asObservable();
    }

    get filters(): DashboardFilters {
        return this._filters.getValue();
    }

    set filters(value: DashboardFilters) {
        this._filters.next(value);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    getListTopWorkOrders(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/workorders/categories/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getListTasks(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/tasks${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getListActivities(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/activities${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getListTopUsers(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/users/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getListMaterials(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/materials/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getListCities(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/workorders/cities/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getListUnitTpes(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/workorders/units/types/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getListStatus(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/workorders/status/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }
}
