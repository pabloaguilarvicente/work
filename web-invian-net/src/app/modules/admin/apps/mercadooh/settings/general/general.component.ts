/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDrawer, MatSidenavModule } from '@angular/material/sidenav';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { environment } from '@environment';
import { FuseMediaWatcherService } from '@fuse/services/media-watcher';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AppsComponent } from '@modules/admin/apps/mercadooh/settings/general/apps/apps.component';
import { CarrouselComponent } from '@modules/admin/apps/mercadooh/settings/general/carrousel/carrousel.component';
import { CategoryComponent } from '@modules/admin/apps/mercadooh/settings/general/category/category.component';
import { CostPerDayFilterComponent } from '@modules/admin/apps/mercadooh/settings/general/cost-per-day-filter/cost-per-day-filter.component';
import { CurrencyComponent } from '@modules/admin/apps/mercadooh/settings/general/currency/currency.component';
import { DimensionsComponent } from '@modules/admin/apps/mercadooh/settings/general/dimensions/dimensions.component';
import { EcommerceComponent } from '@modules/admin/apps/mercadooh/settings/general/ecommerce/ecommerce.component';
import { ExperiencesComponent } from '@modules/admin/apps/mercadooh/settings/general/experiences/experiences.component';
import {
    App,
    Carousel,
    CostPerDay,
    Dimension,
    ExperienceGroup,
    Platform,
    SocialMedia,
    Step,
    panelList,
} from '@modules/admin/apps/mercadooh/settings/general/general.model';
import { GeneralSettingsMercadoohService } from '@modules/admin/apps/mercadooh/settings/general/general.service';
import { LinksInformationComponent } from '@modules/admin/apps/mercadooh/settings/general/links-information/links-information.component';
import { SocialMediaComponent } from '@modules/admin/apps/mercadooh/settings/general/social-media/social-media.component';
import { StepsComponent } from '@modules/admin/apps/mercadooh/settings/general/steps/steps.component';
import { TranslateModule } from '@ngx-translate/core';
import { Panel } from '@shared/models/panel.models';
import { ResponseI } from '@shared/models/response.models';
import { get } from 'lodash-es';
import { Observable, Subject, map, takeUntil } from 'rxjs';

@Component({
    selector: 'settings-general',
    templateUrl: './general.component.html',
    imports: [
        InvianBreadCrumbComponent,
        LinksInformationComponent,
        CostPerDayFilterComponent,
        DimensionsComponent,
        SocialMediaComponent,
        AppsComponent,
        CarrouselComponent,
        StepsComponent,
        ExperiencesComponent,
        CurrencyComponent,
        CategoryComponent,
        EcommerceComponent,
        MatButtonModule,
        TranslateModule,
        MatIconModule,
        MatProgressSpinnerModule,
        NgClass,
        MatSidenavModule,
    ],
})
export class GeneralSettingsMercadoohComponent implements OnInit, IDeactivateComponent, OnDestroy {
    @ViewChild('drawer') drawer!: MatDrawer;

    public drawerMode: 'over' | 'side' = 'side';
    public drawerOpened = true;
    public panels: Panel[] = [];
    public selectedPanel = 'ecommerce';
    private onDestroy = new Subject<void>();
    public pageView: 'reader' | 'editor' = 'reader';
    public isLoading = false;
    public currencyForm!: FormGroup;
    public categoryForm!: FormGroup;
    public platformSettingsForm!: FormGroup;
    public platform: Platform[] = [];
    private settingsId!: number;
    private settings!: ResponseI;
    public costPerDay: CostPerDay[] = [];
    public dimensions: Dimension[] = [];
    public socialMedias: SocialMedia[] = [];
    public apps: App[] = [];
    public carouselImages: Carousel[] = [];
    public stepImages: Step[] = [];
    private options: any;
    public experienceGroup?: ExperienceGroup;

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private formBuilder: FormBuilder,
        private changeDetectorRef: ChangeDetectorRef,
        private invianMessages: InvianMessagesService,
        private fuseMediaWatcherService: FuseMediaWatcherService,
        private settingsService: GeneralSettingsMercadoohService,
        private invianConfirmation: InvianConfirmationService
    ) {
        this.activatedRoute.fragment.subscribe((fragment) => {
            this.selectedPanel = fragment ?? 'ecommerce';
        });
        this.initFormSettings();
        this.initFormCurrency();
        this.initFormCategry();
    }

    /**
     * On Init
     */
    ngOnInit(): void {
        // Setup available panels
        this.panels = panelList;

        // Subscribe to media changes
        this.onMediaChange();

        this.getSettings();
        this.getClientSettings();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Init Form Settings
     */
    private initFormSettings(): void {
        this.platformSettingsForm = this.formBuilder.group({
            name: ['', [Validators.minLength(3), Validators.maxLength(150)]],
            domain: ['', [Validators.minLength(3)]],
            title: ['', [Validators.minLength(3)]],
            description: ['', [Validators.minLength(1)]],
            information_links: this.formBuilder.group({
                complaints_book_url: ['', Validators.minLength(3)],
                terms_conditions_url: ['', Validators.minLength(3)],
                privacy_policies_url: ['', Validators.minLength(3)],
            }),
            analytics: this.formBuilder.group({
                google: ['', Validators.minLength(3)],
            }),
            payment_gateway: this.formBuilder.group({
                method: [null, Validators.required],
                public_key: ['', Validators.minLength(3)],
                access_token: ['', Validators.minLength(3)],
                client_id: ['', Validators.minLength(3)],
                with_pix: false,
                choose_currency: false,
            }),
            layout: this.formBuilder.group({
                logo_url: [null, Validators.required],
                icon_url: [null, Validators.required],
                preview_url: [null, Validators.required],
                carousel: null,
                steps: null,
            }),
            limit: this.formBuilder.group({
                content: [null, Validators.required],
                days_before_payment: [null, Validators.required],
            }),
            maps: this.formBuilder.group({
                marker_type: [null, Validators.required],
            }),
        });

        this.experienceGroup = {
            title: [
                { lang: 'es', text: '' },
                { lang: 'en', text: '' },
                { lang: 'pt', text: '' },
            ],
            subtitle: [
                { lang: 'es', text: '' },
                { lang: 'en', text: '' },
                { lang: 'pt', text: '' },
            ],
            experiences: [],
        };
    }

    /**
     * Init Form Currency
     */
    private initFormCurrency(): void {
        this.currencyForm = this.formBuilder.group({
            currency: [null, Validators.required],
        });
    }

    /**
     * Init Form Category
     */
    private initFormCategry(): void {
        this.categoryForm = this.formBuilder.group({
            category: [null, Validators.required],
        });
    }

    /**
     * Subscribe to media changes
     */
    private onMediaChange(): void {
        this.fuseMediaWatcherService.onMediaChange$.pipe(takeUntil(this.onDestroy)).subscribe(({ matchingAliases }) => {
            // Set the drawerMode and drawerOpened
            if (matchingAliases.includes('lg')) {
                this.drawerMode = 'side';
                this.drawerOpened = true;
            } else {
                this.drawerMode = 'over';
                this.drawerOpened = false;
            }

            // Mark for check
            this.changeDetectorRef.markForCheck();
        });
    }

    /**
     * Set Currency
     * @param id
     */
    private setCurrency(id: number): void {
        this.currencyForm.controls['currency'].setValue(id);
        this.currencyForm.markAsPristine();
    }

    /**
     * Set Category
     * @param id
     */
    private setCategory(ids: number[]): void {
        /* Currently only allows one category */
        if (ids.length > 0) this.categoryForm.controls['category'].setValue(ids[0]);
        this.categoryForm.markAsPristine();
    }

    /**
     * set Settings
     */
    private setSettings(response: ResponseI): void {
        if (get(response, 'data[0].options')) {
            this.settingsId = response.data[0].id;
            if (response.data[0].options) this.options = response.data[0].options;
            if (response.data[0].currency) this.setCurrency(response.data[0].currency.id);
            if (this.options?.categories_to_notify) this.setCategory(this.options.categories_to_notify);
        }
        this.markAllPristine();
    }

    /**
     * Set Client Settings
     */
    private setClientSettings(): void {
        const settings = this.platform[0];
        this.platformSettingsForm.setValue({
            name: settings?.name || null,
            title: settings?.title || null,
            description: settings?.description || null,
            domain: settings?.domain || null,
            information_links: {
                complaints_book_url: settings?.information_links?.complaints_book_url || null,
                terms_conditions_url: settings?.information_links?.terms_conditions_url || null,
                privacy_policies_url: settings?.information_links?.privacy_policies_url || null,
            },
            analytics: {
                google: settings?.analytics?.google || null,
            },
            payment_gateway: {
                method: settings?.payment_gateway?.method || null,
                access_token: settings?.payment_gateway?.access_token || null,
                public_key: settings?.payment_gateway?.public_key || null,
                client_id: settings?.payment_gateway?.client_id || null,
                with_pix: settings?.payment_gateway?.with_pix || false,
                choose_currency: settings?.payment_gateway?.choose_currency || false,
            },
            layout: {
                logo_url: settings?.layout?.logo_url || null,
                icon_url: settings?.layout?.icon_url || null,
                preview_url: settings?.layout?.preview_url || null,
                carousel: [],
                steps: [],
            },
            limit: {
                content: settings?.limit?.content || null,
                days_before_payment: settings?.limit?.days_before_payment || null,
            },
            maps: {
                marker_type: settings?.maps?.marker_type || null,
            },
        });

        this.costPerDay = settings?.filters?.cost_per_day;
        this.dimensions = settings?.filters?.dimensions;
        this.socialMedias = settings?.social_media;
        this.apps = settings?.apps;
        this.carouselImages = settings?.layout?.carousel;
        this.stepImages = settings?.layout?.steps;

        this.costPerDay?.forEach((item, index) => (item.id = index + 1));
        this.dimensions?.forEach((item, index) => (item.id = index + 1));
        this.carouselImages?.forEach((item, index) => (item.id = index + 1));
        this.stepImages?.forEach((item, index) => (item.id = index + 1));

        if (settings?.layout?.experience_group) this.experienceGroup = settings?.layout?.experience_group || null;
        this.markAllPristine();
    }

    private editUserCategory(): void {
        this.categoryForm.disable();
        this.isLoading = true;
        const params = {
            currencies_id: this.currencyForm.controls['currency'].value,
            options: this.options,
        };
        /* Currently only allows one category */
        params.options.categories_to_notify = [this.categoryForm.controls['category'].value];

        this.settingsService.editSettings(this.settingsId, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getSettings();
            },
            error: () => {
                this.markAllPristine();
            },
        });
    }

    private markAllPristine(): void {
        this.isLoading = false;
        this.platformSettingsForm.enable();
        this.categoryForm.enable();
        this.currencyForm.enable();
        this.platformSettingsForm.markAsPristine();
        this.categoryForm.markAsPristine();
        this.currencyForm.markAsPristine();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Navigate to the panel
     *
     * @param panel
     */
    public goToPanel(panel: string): void {
        if (this.platformSettingsForm?.dirty || this.currencyForm?.dirty || this.categoryForm?.dirty) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((result) => {
                    if (result === 'confirmed') {
                        this.setSettings(this.settings);
                        this.setClientSettings();
                        this.selectedPanel = panel;
                        this.router.navigate([], {
                            fragment: panel,
                        });
                        // Close the drawer on 'over' mode
                        if (this.drawerMode === 'over') {
                            this.drawer.close();
                        }
                    }
                });
        } else {
            this.setSettings(this.settings);
            this.setClientSettings();
            this.selectedPanel = panel;
            this.router.navigate([], {
                fragment: panel,
            });
            // Close the drawer on 'over' mode
            if (this.drawerMode === 'over') {
                this.drawer.close();
            }
        }
    }

    /**
     * Get the details of the panel
     *
     * @param id
     */
    public getPanelInfo(id: string): Panel | undefined {
        return this.panels.find((panel) => panel.id === id);
    }

    /**
     * Track by function for ngFor loops
     *
     * @param index
     * @param item
     */
    public trackByFn(index: number, item: any): number {
        return item.id || index;
    }

    /**
     * Get Settings
     */
    public getSettings(): void {
        this.settingsService.getSettings().subscribe({
            next: (response) => {
                const settings = response;
                this.settings = settings;
                this.setSettings(this.settings);
            },
        });
    }

    /**
     * Get Client Settings
     */
    public getClientSettings(): void {
        this.platformSettingsForm.disable();
        this.settingsService.getPlatformSettings().subscribe({
            next: (response) => {
                if (response.data && response.data.length > 0) {
                    this.platform = response.data;
                    this.setClientSettings();
                }
            },
        });
    }

    public submit(): void {
        if (this.currencyForm.dirty || this.categoryForm.dirty) {
            this.editUserCategory();
        }

        if (this.platformSettingsForm.dirty) {
            this.editClientSettings();
        }
    }

    public editClientSettings(): void {
        this.platformSettingsForm.disable();
        this.isLoading = true;
        this.pageView = 'reader';
        this.costPerDay?.forEach((item, index) => (item.id = index + 1));
        this.dimensions?.forEach((item, index) => (item.id = index + 1));
        this.carouselImages?.forEach((item, index) => (item.id = index + 1));
        this.stepImages?.forEach((item, index) => (item.id = index + 1));

        this.experienceGroup?.experiences!.forEach((item, index) => (item.id = index + 1));

        const params: Platform = this.platformSettingsForm.getRawValue();
        params.api_url = environment.mercadoohUrl;
        params.filters = { cost_per_day: this.costPerDay, dimensions: this.dimensions };
        params.social_media = this.socialMedias;
        params.apps = this.apps;
        params.layout.carousel = this.carouselImages;
        params.layout.steps = this.stepImages;
        params.layout.experience_group = this.experienceGroup!;

        switch (params.payment_gateway.method) {
            case 'mercadopago':
                delete params.payment_gateway.client_id;
                break;
            case 'paypal':
                delete params.payment_gateway.public_key;
                delete params.payment_gateway.access_token;
                break;
        }

        if (this.platform.length > 0) {
            const settings = this.platform[0];
            if (!settings || !settings.id) {
                return;
            }
            this.settingsService.editPlatformSettings(settings.id, params).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.platform = [response.data];
                    this.setClientSettings();
                },
                error: () => {
                    this.markAllPristine();
                },
            });
        } else {
            this.settingsService.addPlatformSettings(params).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.platform = [response.data];
                    this.setClientSettings();
                    this.isLoading = false;
                },
                error: () => {
                    this.isLoading = false;
                    this.markAllPristine();
                },
            });
        }
    }

    /**
     * Alert User Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.categoryForm?.dirty || this.currencyForm?.dirty || this.platformSettingsForm?.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
