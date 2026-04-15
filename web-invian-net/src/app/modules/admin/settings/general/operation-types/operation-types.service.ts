import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { OperationType } from '@modules/admin/settings/general/operation-types/operation-types.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class OperationTypesService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(OperationType & Timestamps)[]>> {
        const endpoint = `types/operations${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(OperationType & Timestamps)[]>>(endpoint);
    }

    get(id: number, params?: QueryParams): Observable<ResponseI<OperationType & Timestamps>> {
        const endpoint = `types/operations/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OperationType & Timestamps>>(endpoint);
    }

    create(data: OperationType): Observable<ResponseI<OperationType & Timestamps>> {
        const endpoint = 'types/operations';
        return this.http.post<ResponseI<OperationType & Timestamps>>(endpoint, data);
    }

    update(id: number, data: OperationType): Observable<ResponseI<OperationType & Timestamps>> {
        const endpoint = `types/operations/${id}`;
        return this.http.put<ResponseI<OperationType & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `types/operations/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
