import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat } from '@invian/pipes/dates/dates.models';
import {
    ActionsLogsFilters,
    GroupRequestsByUsersDays,
} from '@modules/admin/settings/users/actions-logs/actions-logs.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { format } from 'date-fns';
import { cloneDeep } from 'lodash-es';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ActionsLogService {
    private _filters: ActionsLogsFilters = {
        start: `${format(new Date(), DateFormat.DATE_01) + DateFormat.START_HOUR}`,
        end: `${format(new Date(), DateFormat.DATE_01) + DateFormat.END_HOUR}`,
        method: [],
    };

    private _filterChange: Subject<ActionsLogsFilters> = new Subject<ActionsLogsFilters>();

    get filters$(): ActionsLogsFilters {
        return this._filters;
    }

    get filterChange$(): Observable<ActionsLogsFilters> {
        return this._filterChange.asObservable();
    }

    onFiltering(value: ActionsLogsFilters): void {
        this._filters = cloneDeep(value);
        this._filterChange.next(this._filters);
    }

    constructor(private _http: HttpClient) {}

    getRequestGroupByUsersDays(params?: QueryParams): Observable<ResponseI<GroupRequestsByUsersDays[]>> {
        const endpoint = `logger/custom/users/days${BaseUrl.setUriParams(params)}`;
        return this._http.get<ResponseI<GroupRequestsByUsersDays[]>>(endpoint);
    }

    getRequestsByUsers(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `logger/custom/users${BaseUrl.setUriParams(params)}`;
        return this._http.get<ResponseI>(endpoint);
    }

    getRequestsGroupByResourcesUsers(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `logger/custom/users/resources${BaseUrl.setUriParams(params)}`;
        return this._http.get<ResponseI>(endpoint);
    }

    getRequestByPlatform(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `logger/custom/counts/platform${BaseUrl.setUriParams(params)}`;
        return this._http.get<ResponseI>(endpoint);
    }
}
