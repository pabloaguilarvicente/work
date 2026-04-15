/* eslint-disable @typescript-eslint/no-explicit-any */
import { inject, Injectable } from '@angular/core';
import { environment } from '@environment';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WebSocketService {
    private WEB_SOCKET_URL = environment.webSocketUrl;
    private socket: WebSocket | null = null;
    private invianMessages = inject(InvianMessagesService);

    private onOpenSubject = new Subject<Event>();
    private onMessageSubject = new Subject<any>();
    private onErrorSubject = new Subject<Event>();

    // -----------------------------------------------------------------------------------------------------
    // @ Functions
    // -----------------------------------------------------------------------------------------------------

    connect(): void {
        if (this.socket) {
            this.socket.close();
        }

        this.socket = new WebSocket(this.WEB_SOCKET_URL);

        /* WHEN CONNECTION IS OPEN */
        this.socket.onopen = (event: Event) => {
            this.onOpenSubject.next(event);
        };

        /* WHEN RECEIVING MESSAGES FROM WEBSOCKET */
        this.socket.onmessage = (event: MessageEvent) => {
            try {
                const data = JSON.parse(event.data);
                this.onMessageSubject.next(data);
            } catch {
                this.onMessageSubject.next(event.data);
            }
        };

        this.socket.onerror = (event: Event) => {
            this.invianMessages.error('not_connection.description', 'not_connection.label');
            this.onErrorSubject.next(event);
        };
    }

    send(message: any): void {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify(message));
        }
    }

    disconnect(): void {
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    get onOpen$(): Observable<Event> {
        return this.onOpenSubject.asObservable();
    }

    get onMessage$(): Observable<any> {
        return this.onMessageSubject.asObservable();
    }

    get onError$(): Observable<Event> {
        return this.onErrorSubject.asObservable();
    }
}
