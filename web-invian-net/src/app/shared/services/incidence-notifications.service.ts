/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class IncidenceNotificationsService {
    constructor(private http: HttpClient) {}

    getIncidenceNotifications<T>(): Observable<ResponseI<T>> {
        const endpoint = 'incidences/notifications';
        return this.http.get<ResponseI<T>>(endpoint);
    }

    addIncidenceNotifications<T, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = 'incidences/notifications';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    updateIncidenceNotifications<T, M = any>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `incidences/notifications/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }
}
