import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { UsersGroupUser } from '@modules/admin/apps/task/settings/general/users-groups/users-groups';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

interface AddUser {
    groups_id?: number;
    users_id?: number;
}

@Injectable({
    providedIn: 'root',
})
export class UsersGroupsUsersService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    private _updateUserList = new Subject<void>();

    get updateUserList(): Observable<void> {
        return this._updateUserList.asObservable();
    }

    set updateUserList(value: void) {
        this._updateUserList.next(value);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    /* Services */
    getUsers<T = UsersGroupUser>(params?: QueryParams): Observable<ResponseI<T[]>> {
        const endpoint = `task/groups/users${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T[]>>(endpoint);
    }

    getUser(id: number): Observable<ResponseI<UsersGroupUser>> {
        const endpoint = `task/groups/users/${id}`;
        return this.http.get<ResponseI<UsersGroupUser>>(endpoint);
    }

    addUser(data: AddUser): Observable<ResponseI<UsersGroupUser>> {
        const endpoint = 'task/groups/users';
        return this.http.post<ResponseI<UsersGroupUser>>(endpoint, data);
    }

    editUser(id: number, data: UsersGroupUser): Observable<ResponseI<UsersGroupUser>> {
        const endpoint = `task/groups/users/${id}`;
        return this.http.put<ResponseI<UsersGroupUser>>(endpoint, data);
    }

    deleteUser(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `task/groups/users/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getResponsibles(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/workorders/users/responsibles${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getCustomPersons(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/persons${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }
}
