/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { NavigationService } from '@core/navigation/navigation.service';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianUploadingService } from '@invian/services/uploading-list/uploading-list.service';
import { Authentication } from '@modules/auth/auth.models';
import { LoginData, LoginResponse } from '@modules/auth/sign-in/sign-in.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { ProfileService } from '@shared/services/profile.service';
import { chain } from 'lodash';
import { Observable, of, switchMap } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AuthService {
    /**
     * Constructor
     */
    constructor(
        private http: HttpClient,
        private invianFiltersService: InvianFiltersService,
        private invianUploadingService: InvianUploadingService,
        private profileService: ProfileService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    /**
     * Setter & getter for access token
     */
    set token(value: string) {
        localStorage.setItem('token', value);
    }

    get token(): string {
        return localStorage.getItem('token') ?? '';
    }

    /**
     * Setter & getter for access token
     */
    set expire(value: string) {
        localStorage.setItem('expire', value);
    }

    get expire(): string {
        return localStorage.getItem('expire') ?? '';
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Sign out
     */
    signOut(): Observable<boolean> {
        const role = this.invianFiltersService.get('role', 'global') ?? 'media_owner';

        switch (role) {
            case 'media_owner':
                // Logout
                this.logout().subscribe();
                break;
            case 'advertiser':
                // Logout
                this.nucleoohLogout().subscribe();
                break;
        }

        this.clearLocalStorage();
        this.invianUploadingService.forceFinish();

        // Return the observable
        return of(true);
    }

    // Clear Locale Storage
    clearLocalStorage(): Observable<boolean> {
        // Clear Filters
        this.invianFiltersService.clear();

        // Remove the access token from the local storage
        const lang = localStorage.getItem('lang') ?? 'en';
        const filters = localStorage.getItem('filters') ?? '{}';

        localStorage.clear();
        sessionStorage.clear();

        localStorage.setItem('lang', lang);
        localStorage.setItem('filters', filters);

        // Return the observable
        return of(true);
    }

    check(): Observable<boolean> {
        // Check the access token availability and the profile
        if (!this.token || !this.expire || !this.profileService.profile) {
            return of(false);
        }

        // Check the access token expire date
        if (Authentication.isTokenExpired()) {
            return of(false);
        }

        return of(true);
    }

    hasPermission(route: string): Observable<boolean> {
        const navigation = inject(NavigationService).navigation;
        const isPermitted = chain(navigation)
            .some(['link', BaseUrl.clearRouterUrl(route)])
            .value();
        // return of(isPermitted || route === '/404');
        return of(true);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    /**
     * Sign in
     * @param credentials
     */
    login(data: LoginData): Observable<ResponseI<LoginResponse>> {
        const body = data;
        const endpoint = 'session';
        return this.http.post<ResponseI<LoginResponse>>(endpoint, body).pipe(
            switchMap((response) => {
                const data = response.data;

                // Store the access token in the local storage
                this.token = data.token;

                // Store the expire in the local storage
                this.expire = data.expire.toString();

                return of(response);
            })
        );
    }

    logout<T>(): Observable<ResponseI<T>> {
        const endpoint = 'session';
        return this.http.delete<ResponseI<T>>(endpoint);
    }

    forgotPassword<T, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = 'session/forgot_password';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    verifyToken<T>(params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `session/verify_token${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    resetPassword<T, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = 'session/reset_password';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Nucleooh Services
    // -----------------------------------------------------------------------------------------------------

    /**
     * Sign in
     * @param credentials
     * @deprecated
     */
    nucleoohLogin(data: LoginData): Observable<ResponseI<LoginResponse>> {
        const body = data;
        const endpoint = 'nucleooh/session';
        return this.http.post<ResponseI<LoginResponse>>(endpoint, body).pipe(
            switchMap((response) => {
                const data = response.data;

                // Store the access token in the local storage
                this.token = data.token;

                // Store the expire in the local storage
                this.expire = data.expire.toString();

                return of(response);
            })
        );
    }

    nucleoohV2Login(data: LoginData): Observable<ResponseI<LoginResponse>> {
        const body = data;
        const endpoint = 'nucleooh/v2/session';
        return this.http.post<ResponseI<LoginResponse>>(endpoint, body).pipe(
            switchMap((response) => {
                const data = response.data;

                // Store the access token in the local storage
                this.token = data.token;

                // Store the expire in the local storage
                this.expire = data.expire.toString();

                return of(response);
            })
        );
    }

    nucleoohLogout<T>(): Observable<ResponseI<T>> {
        const endpoint = 'nucleooh/v2/session';
        return this.http.delete<ResponseI<T>>(endpoint);
    }

    nucleoohForgotPassword<T, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = 'nucleooh/v2/session/forgot_password';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    nucleoohVerifyToken<T>(params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `nucleooh/v2/session/verify_token${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    nucleoohResetPassword<T, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = 'nucleooh/v2/session/reset_password';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }
}
