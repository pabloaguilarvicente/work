import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { UsersGroups } from '@modules/admin/apps/task/settings/general/users-groups/users-groups';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class UsersGroupsService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    private _usersGroupName = new Subject<string>();

    get usersGroupName(): Observable<string> {
        return this._usersGroupName.asObservable();
    }

    set usersGroupName(name: string) {
        this._usersGroupName.next(name);
    }

    private _usersGroupId = new Subject<number>();

    get usersGroupId(): Observable<number> {
        return this._usersGroupId.asObservable();
    }

    set usersGroupId(id: number) {
        this._usersGroupId.next(id);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    getUsersGroups(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/groups${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getUsersGroup(id: number): Observable<ResponseI> {
        const endpoint = `task/groups/${id}`;
        return this.http.get<ResponseI>(endpoint);
    }

    addUsersGroup(data: UsersGroups): Observable<ResponseI> {
        const endpoint = 'task/groups';
        return this.http.post<ResponseI>(endpoint, data);
    }

    editUsersGroup(id: number, data: UsersGroups): Observable<ResponseI> {
        const endpoint = `task/groups/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    deleteUsersGroup(id: number): Observable<ResponseI> {
        const endpoint = `task/groups/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }
}
