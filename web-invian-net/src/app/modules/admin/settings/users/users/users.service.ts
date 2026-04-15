/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { User, UserRequest } from '@modules/admin/settings/users/users/users.model';
import { Person } from '@shared/models/person.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class UsersService {
    private personIdObservable = new Subject<number>();
    private userIdObservable = new Subject<number>();

    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    getPersonId(): Observable<number> {
        return this.personIdObservable.asObservable();
    }

    setPersonid(personId: number): void {
        this.personIdObservable.next(personId);
    }

    getUserId(): Observable<number> {
        return this.userIdObservable.asObservable();
    }

    setUserid(userId: number): void {
        this.userIdObservable.next(userId);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    getUsers(params?: QueryParams): Observable<ResponseI<User[]>> {
        const endpoint = `persons${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<User[]>>(endpoint);
    }

    getPersons(params?: QueryParams): Observable<PaginatedResponse<Person[]>> {
        const endpoint = `persons${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Person[]>>(endpoint);
    }

    getUser(id: number): Observable<ResponseI<User>> {
        const endpoint = `persons/${id}`;
        return this.http.get<ResponseI<User>>(endpoint);
    }

    addUser(data: UserRequest): Observable<ResponseI<User>> {
        const endpoint = 'persons';
        return this.http.post<ResponseI<User>>(endpoint, data);
    }

    saveUser(data: UserRequest, id: number): Observable<ResponseI<User>> {
        const endpoint = `persons/${id}`;
        return this.http.put<ResponseI<User>>(endpoint, data);
    }

    deletePerson(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `persons/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    createUser(person: number, data: any): Observable<ResponseI<User>> {
        const endpoint = `persons/${person}/users`;
        return this.http.post<ResponseI<User>>(endpoint, data);
    }

    deleteUser(idPerson: number, idUser: number): Observable<ResponseI<boolean>> {
        const endpoint = `persons/${idPerson}/users/${idUser}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
