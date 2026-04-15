import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';
import { BoardLicence, BoardLicenceCreate } from './board-licence';

@Injectable({
    providedIn: 'root',
})
export class BoardLicenceService {
    constructor(private http: HttpClient) {}

    assign(data: BoardLicenceCreate): Observable<ResponseI<BoardLicence>> {
        const endpoint = 'board/licences';
        return this.http.post<ResponseI<BoardLicence>>(endpoint, data);
    }

    unassign(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `board/licences/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    editLicence<T>(id: number, data: any): Observable<ResponseI<T>> {
        const endpoint = `board/licences/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }
}
