import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { MaterialCategory } from '@modules/admin/settings/general/material-categories/material-categories.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class MaterialCategoriesService {
    constructor(private _http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(MaterialCategory & Timestamps)[]>> {
        const endpoint = `categories/materials${BaseUrl.setUriParams(params)}`;
        return this._http.get<ResponseI<(MaterialCategory & Timestamps)[]>>(endpoint);
    }

    get(id: number): Observable<ResponseI<MaterialCategory & Timestamps>> {
        const endpoint = `categories/materials/${id}`;
        return this._http.get<ResponseI<MaterialCategory & Timestamps>>(endpoint);
    }

    create(data: Partial<MaterialCategory>): Observable<ResponseI<MaterialCategory & Timestamps>> {
        const endpoint = 'categories/materials';
        return this._http.post<ResponseI<MaterialCategory & Timestamps>>(endpoint, data);
    }

    update(id: number, data: Partial<MaterialCategory>): Observable<ResponseI<MaterialCategory & Timestamps>> {
        const endpoint = `categories/materials/${id}`;
        return this._http.put<ResponseI<MaterialCategory & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `categories/materials/${id}`;
        return this._http.delete<ResponseI<boolean>>(endpoint);
    }
}
