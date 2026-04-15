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
export class SettingsService {
    constructor(private http: HttpClient) {}

    getSettingDetails<T>(id: number, params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `screen/configurations/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    updateSetting<T>(id: number, data: any): Observable<ResponseI<T>> {
        const endpoint = `screen/configurations/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    createSetting<T>(data: any): Observable<ResponseI<T>> {
        const endpoint = 'screen/configurations';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    deleteSetting<T>(id: number): Observable<ResponseI<T>> {
        const endpoint = `screen/configurations/${id}`;
        return this.http.delete<ResponseI<T>>(endpoint);
    }
}
