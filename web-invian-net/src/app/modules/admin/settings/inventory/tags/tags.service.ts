import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Tag } from '@modules/admin/settings/inventory/tags/tags.models';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class TagsService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(Tag & Timestamps)[]>> {
        const endpoint = `tags${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(Tag & Timestamps)[]>>(endpoint);
    }

    get(id: number): Observable<ResponseI<Tag & Timestamps>> {
        const endpoint = `tags/${id}`;
        return this.http.get<ResponseI<Tag & Timestamps>>(endpoint);
    }

    create(data: Tag): Observable<ResponseI<Tag & Timestamps>> {
        const endpoint = 'tags';
        return this.http.post<ResponseI<Tag & Timestamps>>(endpoint, data);
    }

    update(id: number, data: Tag): Observable<ResponseI<Tag & Timestamps>> {
        const endpoint = `tags/${id}`;
        return this.http.put<ResponseI<Tag & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `tags/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
