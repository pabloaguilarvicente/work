import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CurrenciesService {
    constructor(private http: HttpClient) {}

    getCurrencies<T>(): Observable<ResponseI<T>> {
        const endpoint = 'currencies';
        return this.http.get<ResponseI<T>>(endpoint);
    }
}
