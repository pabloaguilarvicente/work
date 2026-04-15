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
export class GeneralSettingsTaskService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    getActivities<T>(params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `task/activities${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    getSettings<T>(params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `task${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    updateSettings<T, M = any>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `task/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }
}
