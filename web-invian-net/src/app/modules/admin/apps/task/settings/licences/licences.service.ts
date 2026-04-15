/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { TaskLicence, TaskLicenceRequest } from '@modules/admin/apps/task/settings/licences/licence.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class LicencesService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    assign(data?: TaskLicenceRequest): Observable<ResponseI<TaskLicence>> {
        const endpoint = 'task/licences';
        return this.http.post<ResponseI<TaskLicence>>(endpoint, data);
    }

    unassign(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `task/licences/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    generateReport<T, M = any>(data?: M): Observable<ResponseI<T>> {
        const endpoint = 'task/reports';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    editLicence<T>(id: number, data: any): Observable<ResponseI<T>> {
        const endpoint = `task/licences/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    getLicences(params?: QueryParams): Observable<ResponseI<TaskLicence[]>> {
        const endpoint = `task/licences${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<TaskLicence[]>>(endpoint);
    }

    /**
     * @deprecated Use `series`
     */
    getSeries<T>(params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `task/series${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    getWorkOrdersCategories<T>(params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `task/categories/workorders${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    getGroups<T>(params?: QueryParams): Observable<ResponseI<T[]>> {
        const endpoint = `task/groups${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T[]>>(endpoint);
    }
}
