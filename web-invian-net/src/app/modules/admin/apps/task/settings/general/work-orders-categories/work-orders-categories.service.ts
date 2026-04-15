import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { SimpleModel } from '@shared/models/simple.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WorkOrdersCategoriesService {
    constructor(private _http: HttpClient) {}

    getWorkOrdersCategories(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/categories/workorders${BaseUrl.setUriParams(params)}`;
        return this._http.get<ResponseI>(endpoint);
    }

    getWorkOrdersCategory(id: number): Observable<ResponseI> {
        const endpoint = `task/categories/workorders/${id}`;
        return this._http.get<ResponseI>(endpoint);
    }

    addWorkOrdersCategory(data: SimpleModel): Observable<ResponseI> {
        const endpoint = 'task/categories/workorders';
        return this._http.post<ResponseI>(endpoint, data);
    }

    editWorkOrdersCategory(id: number, data: SimpleModel): Observable<ResponseI> {
        const endpoint = `task/categories/workorders/${id}`;
        return this._http.put<ResponseI>(endpoint, data);
    }

    deleteWorkOrdersCategory(id: number): Observable<ResponseI> {
        const endpoint = `task/categories/workorders/${id}`;
        return this._http.delete<ResponseI>(endpoint);
    }
}
