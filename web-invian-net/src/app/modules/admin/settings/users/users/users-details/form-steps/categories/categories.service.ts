import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Role } from '@modules/admin/settings/users/roles/role.model';
import {
    PersonCategory,
    PersonCategoryRequest,
} from '@modules/admin/settings/users/users/users-details/form-steps/categories/categories.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class UsersCategoriesService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    /**
     * @param id  The person id
     * @param params
     * @returns
     */
    getAll(id: number, params?: QueryParams): Observable<ResponseI<(PersonCategory & Timestamps)[]>> {
        const endpoint = `persons/${id}/categories${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(PersonCategory & Timestamps)[]>>(endpoint);
    }

    create(personId: number, data: PersonCategoryRequest): Observable<ResponseI<PersonCategory & Timestamps>> {
        const endpoint = `persons/${personId}/categories`;
        return this.http.post<ResponseI<PersonCategory & Timestamps>>(endpoint, data);
    }

    update(
        personId: number,
        role: Role,
        data: Omit<PersonCategoryRequest, 'id'>
    ): Observable<ResponseI<PersonCategory & Timestamps>> {
        const endpoint = `persons/${personId}/categories/${role}`;
        return this.http.put<ResponseI<PersonCategory & Timestamps>>(endpoint, data);
    }

    delete(personId: number, personCategoryId: number): Observable<ResponseI<boolean>> {
        const endpoint = `persons/${personId}/categories/${personCategoryId}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
