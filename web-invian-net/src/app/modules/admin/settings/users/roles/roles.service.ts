import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Role, RoleNavigatonRequest, RolesNavigation } from '@modules/admin/settings/users/roles/role.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class RolesService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getRoles(params?: QueryParams): Observable<ResponseI<Role[]>> {
        const endpoint = `rbac/v2/roles${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Role[]>>(endpoint);
    }

    getRole(id: number): Observable<ResponseI<Role>> {
        const endpoint = `rbac/v2/roles/${id}`;
        return this.http.get<ResponseI<Role>>(endpoint);
    }

    addRole(data: Role): Observable<ResponseI<Role>> {
        const endpoint = 'rbac/v2/roles';
        return this.http.post<ResponseI<Role>>(endpoint, data);
    }

    updateRole(data: Role, id: number): Observable<ResponseI<Role>> {
        const endpoint = `rbac/v2/roles/${id}`;
        return this.http.put<ResponseI<Role>>(endpoint, data);
    }

    deleteRole(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `rbac/v2/roles/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getNavigation(params?: QueryParams): Observable<ResponseI<RolesNavigation[]>> {
        const endpoint = `rbac/v2/custom/roles/navigations${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RolesNavigation[]>>(endpoint);
    }

    addNavigations(data: RoleNavigatonRequest): Observable<ResponseI<RolesNavigation>> {
        const endpoint = 'rbac/v2/roles/navigations';
        return this.http.post<ResponseI<RolesNavigation>>(endpoint, data);
    }

    updateNavigations(id: number, data: RoleNavigatonRequest): Observable<ResponseI<RolesNavigation>> {
        const endpoint = `rbac/v2/roles/navigations/${id}`;
        return this.http.put<ResponseI<RolesNavigation>>(endpoint, data);
    }

    deleteRoleNavigation(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `rbac/v2/roles/navigations/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
