import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Navigation } from '@core/navigation/navigation.types';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import {
    createNestedNavigationItems,
    formatNavigationItems,
    navigation,
    NavigationItem,
    NavigationItemRequest,
} from '@shared/models/navigation.model';
import { ResponseI } from '@shared/models/response.models';
import { nucleoohNavigationItem } from 'app/mock-api/common/navigation/data';
import { Observable, of, ReplaySubject, switchMap } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class NavigationService {
    private _navigation: ReplaySubject<Navigation> = new ReplaySubject<Navigation>(1);

    /**
     * Constructor
     */
    constructor(private http: HttpClient, private invianFiltersService: InvianFiltersService) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    /**
     * Getter for navigation
     */
    get navigation$(): Observable<Navigation> {
        return this._navigation.asObservable();
    }

    /**
     * Setter & getter for navigation
     */
    get navigation() {
        return JSON.parse(localStorage.getItem('navigation') as string);
    }

    set navigation(value: NavigationItem[]) {
        localStorage.setItem('navigation', JSON.stringify(value));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get all navigation data
     */
    get(): Observable<Navigation> {
        const navegationItems = navigation(
            createNestedNavigationItems(this.navigation),
            (this.invianFiltersService.get('role', 'global') ?? 'media_owner') === 'media_owner' ? true : false
        );
        this._navigation.next(navegationItems);
        return of(navegationItems);
    }

    getNavigation(): Observable<ResponseI<NavigationItemRequest[]>> {
        const endpoint = 'session/navigation';
        return this.http.get<ResponseI>(endpoint).pipe(
            switchMap((response) => {
                // Store the navigation in the local storage
                this.navigation = formatNavigationItems(response.data);

                return of(response);
            })
        );
    }

    getNucleoohNavigation(): Observable<ResponseI<NavigationItem[]>> {
        return of({
            code: 200,
            data: nucleoohNavigationItem,
            error: false,
            message: 'OK',
        }).pipe(
            switchMap((response) => {
                // Store the navigation in the local storage
                this.navigation = response.data;

                return of(response);
            })
        );
    }
}
