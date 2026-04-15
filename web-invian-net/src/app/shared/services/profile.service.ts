import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BrandingService } from '@modules/pages/organization/branding/branding.service';
import { TranslateService } from '@ngx-translate/core';
import { Profile } from '@shared/models/profile.models';
import { ResponseI } from '@shared/models/response.models';
import { get, merge } from 'lodash-es';
import { BehaviorSubject, Observable, of, switchMap } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ProfileService {
    private _profile: BehaviorSubject<Profile>;

    /**
     * Constructor
     */
    constructor(
        private http: HttpClient,
        private translateService: TranslateService,
        private brandingService: BrandingService
    ) {
        // initialization
        this._profile = new BehaviorSubject(JSON.parse(localStorage.getItem('profile') as string));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    /**
     * Setter & getter & observable for profile
     */
    set profile(data: Profile) {
        // Merge the new data over to the current data
        const profile = merge({}, data);

        localStorage.setItem('profile', JSON.stringify(profile));

        // Set the active lang
        if (profile.client?.settings?.language?.abbr) {
            this.translateService.use(profile.client.settings.language.abbr);
        }

        // Update the branding service
        if (profile.client?.brand?.platform_colors?.primary) {
            this.brandingService.updateLayoutColor(profile.client.brand.platform_colors.primary);
        } else {
            this.brandingService.updateTheme('theme-default');
        }

        this.brandingService.updateColorMode(get(profile, 'setting.color_mode', 'auto'));
        this.brandingService.updateLayoutStyle(get(profile, 'setting.layout_style', 'modern'));

        // Execute the observable
        this._profile.next(profile);
    }

    get profile() {
        return JSON.parse(localStorage.getItem('profile') as string);
    }

    get profile$(): Observable<Profile> {
        return this._profile.asObservable();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    updateAppearance(): void {
        this.brandingService.updateColorMode(get(this.profile, 'setting.color_mode', 'auto'));
        this.brandingService.updateLayoutStyle(get(this.profile, 'setting.layout_style', 'modern'));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    getProfile(): Observable<ResponseI<Profile>> {
        const endpoint = 'session/profile';
        return this.http.get<ResponseI<Profile>>(endpoint).pipe(
            switchMap((response) => {
                // Store the profile in the local storage
                this.profile = response.data;

                return of(response);
            })
        );
    }

    /**
     * @deprecated
     */
    getNucleoohProfile(): Observable<ResponseI<Profile>> {
        const endpoint = 'nucleooh/session/profile';
        return this.http.get<ResponseI<Profile>>(endpoint).pipe(
            switchMap((response) => {
                // Store the profile in the local storage
                this.profile = response.data;

                return of(response);
            })
        );
    }

    getNucleoohV2Profile(): Observable<ResponseI<Profile>> {
        const endpoint = 'nucleooh/v2/session/profile';
        return this.http.get<ResponseI<Profile>>(endpoint).pipe(
            switchMap((response) => {
                // Store the profile in the local storage
                this.profile = response.data;

                return of(response);
            })
        );
    }

    public userIsSalesExecutive(): boolean {
        const profile = this.profile;
        const currentSaleExecutiveCategory = get(profile, 'client.settings.campaigns_categories_responsables_id');
        if (!currentSaleExecutiveCategory) return false;

        const categoriesIds = profile.categories.map((category) => category.id);
        return categoriesIds.some((id) => currentSaleExecutiveCategory.includes(id));
    }
}
