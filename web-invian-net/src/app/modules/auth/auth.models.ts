import { inject } from '@angular/core';
import { AuthService } from '@modules/auth/auth.service';

export class Authentication {
    static isTokenExpired(): boolean {
        const date = this.getTokenExpirationDate();
        if (!date) return true;
        return !(date.valueOf() > new Date().valueOf());
    }

    static getTokenExpirationDate(): Date | null {
        const expire = inject(AuthService).expire;
        if (!expire) return null;
        const expirationDate: number = JSON.parse(expire);
        const date = new Date(0);
        date.setUTCSeconds(expirationDate);
        return date;
    }
}
