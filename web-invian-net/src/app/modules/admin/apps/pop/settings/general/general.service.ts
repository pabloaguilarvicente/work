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
export class GeneralSettingsPopService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    getSettings<T>(params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `pop/v2${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    updateSetting<T, M = any>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `pop/v2/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    updateItem<T, M = any>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `templates/items/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    getItem<T>(id: number, params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `templates/items/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    deleteItem<T>(id: number): Observable<ResponseI<T>> {
        const endpoint = `templates/items/${id}`;
        return this.http.delete<ResponseI<T>>(endpoint);
    }

    addItem<T, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = 'templates/items';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    updateTemplate<T, M = any>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `templates/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    getTemplate<T>(id: number): Observable<ResponseI<T>> {
        const endpoint = `templates/${id}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }
}
