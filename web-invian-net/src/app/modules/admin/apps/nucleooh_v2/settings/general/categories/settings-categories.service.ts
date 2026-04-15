import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { SimpleModel } from '@shared/models/simple.model';

@Injectable({
    providedIn: 'root',
})
export class SettingsCategoriesService {
    constructor(private http: HttpClient) {}

    get(id: number): Observable<ResponseI<SimpleModel>> {
        const endpoint = `nucleooh/v2/form_categories/${id}`;
        return this.http.get<ResponseI<SimpleModel>>(endpoint);
    }
    getAll(params?: QueryParams): Observable<ResponseI<SimpleModel[]>> {
        const endpoint = `nucleooh/v2/form_categories${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<SimpleModel[]>>(endpoint);
    }

    create(value: Partial<SimpleModel>): Observable<ResponseI<SimpleModel>> {
        const endpoint = 'nucleooh/v2/form_categories';
        return this.http.post<ResponseI<SimpleModel>>(endpoint, value);
    }

    update(id: number, value: Partial<SimpleModel>): Observable<ResponseI<SimpleModel>> {
        const endpoint = `nucleooh/v2/form_categories/${id}`;
        return this.http.put<ResponseI<SimpleModel>>(endpoint, value);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/form_categories/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
