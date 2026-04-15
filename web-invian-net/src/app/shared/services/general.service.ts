/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GeneralService {
    constructor(private http: HttpClient) {}

    getService<T>(route: string, params?: QueryParams): Observable<PaginatedResponse<T>> {
        const endpoint = `${route}${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<T>>(endpoint);
    }

    deleteFile(files: any): Observable<any> {
        const endpoint = environment.lambdaUrl + '/files/delete';
        return this.http.put<any>(endpoint, files);
    }
}
