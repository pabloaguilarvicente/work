import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ResponseI } from '@shared/models/response.models';
import { QueueProcesses } from '@shared/services/queue-processes/queue-processes.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class QueueProcessesService {
    constructor(private http: HttpClient) {}

    get(queueId: number): Observable<ResponseI<QueueProcesses>> {
        const endpoint = `queue_processes/${queueId}`;
        return this.http.get<ResponseI<QueueProcesses>>(endpoint);
    }
}
