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
export class BreakCategoriesService {
    constructor(private _http: HttpClient) {}

    getBreakCategories(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/categories/breaks${BaseUrl.setUriParams(params)}`;
        return this._http.get<ResponseI>(endpoint);
    }

    getBreakCategory(id: number): Observable<ResponseI> {
        const endpoint = `task/categories/breaks/${id}`;
        return this._http.get<ResponseI>(endpoint);
    }

    addBreakCategory(data: SimpleModel): Observable<ResponseI> {
        const endpoint = 'task/categories/breaks';
        return this._http.post<ResponseI>(endpoint, data);
    }

    deleteBreakCategory(id: number): Observable<ResponseI> {
        const endpoint = `task/categories/breaks/${id}`;
        return this._http.delete<ResponseI>(endpoint);
    }

    saveBreakCategory(id: number, data: SimpleModel): Observable<ResponseI> {
        const endpoint = `task/categories/breaks/${id}`;
        return this._http.put<ResponseI>(endpoint, data);
    }
}
