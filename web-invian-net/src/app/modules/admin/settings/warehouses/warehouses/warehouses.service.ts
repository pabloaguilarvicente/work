import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Warehouse, WarehouseRequest } from '@modules/admin/settings/warehouses/warehouses/warehouses.model';
import { QueryParams, TimestampsBy } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WarehousesService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(Warehouse & TimestampsBy)[]>> {
        const endpoint = `warehouses${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(Warehouse & TimestampsBy)[]>>(endpoint);
    }

    get(id: number, params?: QueryParams): Observable<ResponseI<Warehouse & TimestampsBy>> {
        const endpoint = `warehouses/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Warehouse & TimestampsBy>>(endpoint);
    }

    create(data: WarehouseRequest): Observable<ResponseI<Warehouse & TimestampsBy>> {
        const endpoint = 'warehouses';
        return this.http.post<ResponseI<Warehouse & TimestampsBy>>(endpoint, data);
    }

    update(id: number, data: WarehouseRequest): Observable<ResponseI<Warehouse & TimestampsBy>> {
        const endpoint = `warehouses/${id}`;
        return this.http.put<ResponseI<Warehouse & TimestampsBy>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `warehouses/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
