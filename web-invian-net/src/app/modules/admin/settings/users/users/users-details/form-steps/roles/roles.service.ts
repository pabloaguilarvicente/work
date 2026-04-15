import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    PersonRole,
    PersonRoleRequest,
} from '@modules/admin/settings/users/users/users-details/form-steps/roles/roles.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class UsersRolesService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    getPersonRoles(params?: QueryParams): Observable<ResponseI<PersonRole[]>> {
        const endpoint = `rbac/v2/roles/users${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<PersonRole[]>>(endpoint);
    }

    addPersonRole(data: PersonRoleRequest): Observable<ResponseI<PersonRole>> {
        const endpoint = 'rbac/v2/roles/users';
        return this.http.post<ResponseI<PersonRole>>(endpoint, data);
    }

    savePersonRole(data: PersonRoleRequest, id: number): Observable<ResponseI<PersonRole>> {
        const endpoint = `rbac/v2/roles/users/${id}`;
        return this.http.put<ResponseI<PersonRole>>(endpoint, data);
    }

    removePersonRole(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `rbac/v2/roles/users/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
