import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { FaceSettings } from '@modules/admin/settings/inventory/faces/dialogs/face-prices-dialog/face-settings.model';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class FaceSettingsService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getFaceSettings(id: number): Observable<ResponseI<FaceSettings>> {
        const endpoint = `units/faces/settings/${id}`;
        return this.http.get<ResponseI<FaceSettings>>(endpoint);
    }

    updateFaceSettings(id: number, data: FaceSettings): Observable<ResponseI<FaceSettings>> {
        const endpoint = `units/faces/settings/${id}`;
        return this.http.put<ResponseI<FaceSettings>>(endpoint, data);
    }
}
