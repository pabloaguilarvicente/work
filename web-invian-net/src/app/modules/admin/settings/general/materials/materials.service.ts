import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Material, MaterialRequest } from '@modules/admin/settings/general/materials/materials.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class MaterialsService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(Material & Timestamps)[]>> {
        const endpoint = `/materials${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(Material & Timestamps)[]>>(endpoint);
    }

    get(id: number): Observable<ResponseI<Material & Timestamps>> {
        const endpoint = `materials/${id}`;
        return this.http.get<ResponseI<Material & Timestamps>>(endpoint);
    }

    create(data: MaterialRequest): Observable<ResponseI<Material & Timestamps>> {
        const endpoint = 'materials';
        return this.http.post<ResponseI<Material & Timestamps>>(endpoint, data);
    }

    update(id: number, data: MaterialRequest): Observable<ResponseI<Material & Timestamps>> {
        const endpoint = `materials/${id}`;
        return this.http.put<ResponseI<Material & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `materials/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
