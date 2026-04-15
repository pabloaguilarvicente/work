/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ResponseI } from '@shared/models/response.models';
import { EmailRequest } from '@shared/services/emails/emails.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class EmailsService {
    constructor(private http: HttpClient) {}

    create<T = any>(data: EmailRequest): Observable<ResponseI<T>> {
        const endpoint = 'custom/emails';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }
}
