import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { PersonSettings } from '@modules/pages/profile/appearance/person-settings.model';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PersonSettingsService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    /**
     * get person settings
     */
    getPersonSettings(): Observable<ResponseI<PersonSettings[]>> {
        const endpoint = 'persons/users/settings';
        return this.http.get<ResponseI<PersonSettings[]>>(endpoint);
    }

    /**
     * get person settings
     * @param id type number
     */
    getPersonSetting(id: number): Observable<ResponseI<PersonSettings>> {
        const endpoint = `persons/users/settings/${id}`;
        return this.http.get<ResponseI<PersonSettings>>(endpoint);
    }

    /**
     * update person settings
     * @param id type number
     * @param data
     */
    updatePersonSetting(id: number, data: PersonSettings): Observable<ResponseI<PersonSettings>> {
        const endpoint = `persons/users/settings/${id}`;
        return this.http.put<ResponseI<PersonSettings>>(endpoint, data);
    }
}
