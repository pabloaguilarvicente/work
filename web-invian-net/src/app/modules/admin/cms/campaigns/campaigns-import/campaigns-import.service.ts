import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

interface FileData {
    url: string;
    name: string;
    type: string;
    replicate_to_board: boolean;
}

@Injectable({
    providedIn: 'root',
})
export class CampaignsImportService {
    private _fileData = new BehaviorSubject<FileData | null>(null);

    /**
     * Constructor
     */
    constructor(private httpBackend: HttpBackend) {}

    get fileData() {
        return this._fileData.getValue();
    }

    set fileData(value: FileData | null) {
        this._fileData.next(value);
    }

    getFileUrl(endpoint: string) {
        const httpClient = new HttpClient(this.httpBackend);
        return httpClient.get(endpoint, {
            responseType: 'blob',
        });
    }
}
