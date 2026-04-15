/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import {
    Component,
    effect,
    EventEmitter,
    Input,
    OnChanges,
    OnInit,
    Output,
    signal,
    SimpleChanges,
} from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSliderModule } from '@angular/material/slider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DomSanitizer } from '@angular/platform-browser';
import { CreatorUpdaterInfo } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianUserActionComponent } from '@invian/components/creator-updater-info/user-action/user-action.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Ubication } from '@invian/components/google-map/google-map.model';
import { InvianGoogleMapComponent } from '@invian/components/google-map/invian-google-map/google-map.component';
import { getSizeDialog } from '@invian/components/media-files-dialog/media-files-dialog.models';
import { InvianMediaFilesDialogService } from '@invian/components/media-files-dialog/media-files-dialog.service';
import {
    allTypes,
    FileData,
    Files,
    FileTypes,
    typeAudio,
    typeImage,
    typeVideo,
} from '@invian/components/media-files/media-files.models';
import { InvianTriStateCheckboxComponent } from '@invian/components/tri-state-checkbox/tri-state-checkbox.component';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { Images, ImageSizes } from '@invian/pipes/images/images.models';
import { InvianMapToArrayPipe } from '@invian/pipes/mapToArray/map-to-array.pipe';
import { InvianMimeType2listPipe } from '@invian/pipes/mimeType2list/mime-type2list.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { InvianValidators } from '@invian/validators/validators';
import { OpportunityFlowFormInput } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.model';
import { OpportunitiesFlowService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.service';
import { FormEditor } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/settings-forms.model';
import { SettingsInputType } from '@modules/admin/apps/nucleooh_v2/settings/general/inputs/settings-inputs.model';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import {
    OpportunityFlowForm as NucleoohOpportunityFlowForm,
    OpportunityFlowForm,
} from '@modules/nucleooh/opportunities/opportunities-elements/flow/opportunities-flow.model';
import { NucleoohOpportunitiesFlowService } from '@modules/nucleooh/opportunities/opportunities-elements/flow/opportunities-flow.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { getAllControlsChanges, isFileType } from '@shared/components/form-inputs/form-inputs.helper';
import { getSuccessfulRequests, sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { cloneDeep, isArray, last, maxBy, partition, set, uniq } from 'lodash-es';
import { catchError, forkJoin, map, Observable, of, switchMap } from 'rxjs';

@Component({
    selector: 'invian-setting-form-inputs',
    templateUrl: './form-inputs.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatButtonToggleModule,
        MatIconModule,
        MatSliderModule,
        MatChipsModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        FormsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        MatSelectModule,
        TranslateModule,
        InvianMapToArrayPipe,
        InvianTriStateCheckboxComponent,
        InvianUploadComponent,
        InvianFileDecorationPipe,
        InvianGoogleMapComponent,
        InvianMimeType2listPipe,
        InvianFormSelectFieldComponent,
        InvianUserActionComponent,
    ],
})
export class FormInputsComponent implements OnInit, OnChanges {
    private oportunitiesFlows!: OpportunitiesFlowService | NucleoohOpportunitiesFlowService;

    protected acceptForAudio = [...typeAudio];
    protected acceptForFile = [...allTypes];
    protected acceptForImage = [...typeImage];
    protected acceptForVideo = [...typeVideo];
    protected formGroup: FormGroup = new FormGroup({});
    protected formInputTypes = SettingsInputType;
    protected latitude?: number;
    protected loading: Record<string, boolean> = {
        inputs: false,
        save: false,
    };
    protected longitude?: number;

    protected formFieldConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'label',
        },
    };

    @Input() client: PlatformRole = 'media_owner';
    @Input() disabledReason: string | null = null;
    /**
     * Store the user category name that can complete a form. Store null if the user has the right category
     */
    @Input() onlyThisUserCategoryCanComplete: string | null = null;
    /**
     * Properties of the form
     */
    @Input() formData?: OpportunityFlowForm | NucleoohOpportunityFlowForm;
    @Input() isFlowResponsible = {
        responsables: {
            user_category: '',
            creator_too: false,
        },
        valid: false,
    };
    @Input() isCreator = false;

    @Input() opportunityFlowFormId?: number;
    @Output() formStatus = new EventEmitter<ProcessStatus>();
    /**
     * Emits if the form is required
     * True if at least one field is required, false otherwise
     */
    @Output() isRequired = new EventEmitter<boolean>();

    public countryCode = this.profileService.profile.client?.country.abbr;
    public fileDataMap = new Map<number, FileData & { originalUrl?: string }>();
    /**
     * Form inputs
     * Key: input id
     * Value: input data
     */
    public inputs = new Map<number, OpportunityFlowFormInput>();
    public mapOptions: google.maps.MapOptions = {
        minZoom: 2,
    };

    public userAction: CreatorUpdaterInfo | null = null;

    public cannotEditReason: string | null = null;

    private shouldBeDisabled = signal<boolean>(false);

    /**
     * Constructor
     */
    constructor(
        private moOportunitiesFlows: OpportunitiesFlowService,
        private nucOpportunityiesFlows: NucleoohOpportunitiesFlowService,
        private domSanitizer: DomSanitizer,
        private profileService: ProfileService,
        private invianMediaDialog: InvianMediaFilesDialogService,
        private invianMessages: InvianMessagesService,
        private translateService: TranslateService
    ) {
        effect(() => {
            if (this.shouldBeDisabled()) {
                this.formGroup.disable();
            } else {
                this.formGroup.enable();
            }
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['isFlowResponsible'] || changes['isCreator']) {
            this.handleRoleChange();
        }

        if (changes['disabledReason']) {
            if (this.disabledReason) {
                this.shouldBeDisabled.set(true);
                return;
            }

            if (this.cannotEditReason !== null) {
                return;
            }

            this.shouldBeDisabled.set(false);
        }
    }

    private handleRoleChange(): void {
        if (this.formData?.opportunity_flow.status === ProcessStatus.APPROVED) {
            return;
        }

        const currentRoles: FormEditor[] = [];

        if (this.isCreator) {
            currentRoles.push(FormEditor.CREATOR);
        }

        if (this.isFlowResponsible?.valid) {
            currentRoles.push(FormEditor.FLOW_RESPONSIBLE);
        }

        const formRoles = this.formData?.form?.options?.editors || [FormEditor.CREATOR];

        if (currentRoles.every((role) => !formRoles.includes(role))) {
            const msg: string[] = formRoles.map((role) => {
                if (role === FormEditor.CREATOR) {
                    return this.translateService.instant('forms.creator_too');
                }
                if (role === FormEditor.FLOW_RESPONSIBLE) {
                    return this.translateService.instant('forms.user_category', {
                        value: this.isFlowResponsible.responsables.user_category,
                    });
                }
            });
            const formatter = new Intl.ListFormat(this.translateService.currentLang, {
                style: 'long',
                type: 'conjunction',
            });
            this.cannotEditReason = this.translateService.instant('forms.cannot_edit', {
                value: formatter.format(msg),
            });
            this.shouldBeDisabled.set(true);
            return;
        }

        this.cannotEditReason = null;

        if (!this.disabledReason) {
            this.shouldBeDisabled.set(false);
        }
    }

    ngOnInit(): void {
        this.oportunitiesFlows = this.client === 'media_owner' ? this.moOportunitiesFlows : this.nucOpportunityiesFlows;
        if (this.opportunityFlowFormId) {
            this.getFormInputs();
        }
    }

    public transformToObj(value: string[]): { id: string; label: string }[] {
        return value.sort((a, b) => a.localeCompare(b)).map((v) => ({ id: v, label: v }));
    }

    public getAcceptForFile(types?: string[]): string[] {
        if (!types) return this.acceptForFile;

        if (!isArray(types)) return this.acceptForFile;

        if (types.length === 0) return this.acceptForFile;

        const [fileTypes, mimeTypes] = partition(types, (fileType) => Files.isFileType(fileType));

        const mimes = fileTypes
            .map((fileType) => Files.getMimeTypeOfType(fileType as FileTypes))
            .flat()
            .filter((mimeType) => mimeType !== null) as string[];

        return uniq([...mimes, ...mimeTypes]);
    }

    public computeDisabledReason(): string {
        if (this.loading['save']) {
            return 'loading.label';
        }

        if (this.onlyThisUserCategoryCanComplete) {
            return this.translateService.instant('forms.cannot_complete', {
                value: this.onlyThisUserCategoryCanComplete,
            });
        }

        if (this.disabledReason !== null) {
            return this.disabledReason;
        }

        if (this.inputs.size > 0) {
            if (this.formData?.status === ProcessStatus.COMPLETED && !this.formGroup.dirty) {
                return 'forms.no_dirty';
            }

            if (this.formGroup.invalid) {
                return 'forms.invalid';
            }
        }

        return '';
    }

    public onCancel(): void {
        const fields: OpportunityFlowFormInput[] = Array.from(this.inputs.values());
        this.setFields(fields);
    }

    /**
     *  Handle the modification of a input GPS type. Only for the map.
     * @param event : Event - Event of the input
     * @param formControlName : string - Name of the form control
     */
    public onChangeUbication(event: Event, formControlName: string): void {
        this.formGroup.get(formControlName)?.setValue((event.target as HTMLInputElement).value);
        this.formGroup.get(formControlName)?.updateValueAndValidity();
        this.formGroup.get(formControlName)?.markAsDirty();
    }

    /**
     * Handle the change of a input type FILE, IMAGE, AUDIO, VIDEO
     * @param files : File[] - Files to upload
     * @param inputId : number - Id of the input
     */
    public onFileChange(files: File[], inputId: number): void {
        if (files.length === 0) return;
        this.formGroup.get(inputId.toString())?.setValue(files[0]);
        this.formGroup.get(inputId.toString())?.markAsDirty();

        Files.readFile(files[0]).subscribe({
            next: (response) => {
                const fileData = this.setFileData(response, files[0].type, 'm');
                this.fileDataMap.set(inputId, fileData);
            },
        });
    }

    public onSave(): void {
        this.loading['save'] = true;
        const requests$: Observable<any>[] = getAllControlsChanges(
            this.formGroup.controls,
            this.inputs,
            false,
            this.uploadInputValue
        );

        if (requests$.length === 0) {
            this.loading['save'] = false;
            return;
        }

        this.loading['save'] = true;
        this.formGroup.disable();
        sendObservablesInSequence(requests$)
            .pipe(
                switchMap((data) => {
                    const successful = getSuccessfulRequests(data);
                    return this.oportunitiesFlows.updateFlowFormInputs(this.opportunityFlowFormId!, successful);
                })
            )
            .subscribe({
                next: (response) => {
                    this.handleInputSave(response.data);
                },
                error: () => {
                    this.loading['save'] = false;
                    this.formGroup.enable();
                },
            });
    }

    private uploadInputValue = (key: string, formData: FormData) => {
        return this.oportunitiesFlows.uploadFlowFormInput(Number(key), formData).pipe(
            map((response: any) => ({
                opportunities_forms_inputs_id: Number(key),
                value: response.data.value,
            }))
        );
    };

    /**
     * Creates an array of requests with the input id and the parsed input value to send to the server.
     * Then, sends the requests to the server to update the form inputs, and determines if the form status has changed.
     * If the form status has changed, emits the new status.
     */
    public onComplete(): void {
        const requests$: Observable<any>[] = getAllControlsChanges(
            this.formGroup.controls,
            this.inputs,
            true,
            this.uploadInputValue
        );

        if (requests$.length === 0) {
            this.loading['save'] = true;
            this.oportunitiesFlows
                .updateFlowFormInputs(this.opportunityFlowFormId!, {
                    complete: true,
                })
                .subscribe({
                    next: (response) => {
                        this.handleInputSave(response.data);
                    },
                    error: () => {
                        this.loading['save'] = false;
                        this.formGroup.enable();
                    },
                });
            return;
        }

        this.loading['save'] = true;
        this.formGroup.disable();
        sendObservablesInSequence(requests$)
            .pipe(
                switchMap((data) => {
                    const modifiedData = cloneDeep(data);
                    set(modifiedData, '[0].complete', true);
                    return this.oportunitiesFlows.updateFlowFormInputs(this.opportunityFlowFormId!, modifiedData);
                })
            )
            .subscribe({
                next: (response) => {
                    this.handleInputSave(response.data);
                },
                error: () => {
                    this.loading['save'] = false;
                    this.formGroup.enable();
                },
            });
    }

    public handleInputSave(data: OpportunityFlowFormInput[]): void {
        this.loading['save'] = false;

        this.userAction = {
            id: this.profileService.profile.id,
            date: Dates.format(new Date(), DateFormat.DATETIME_01),
            name: this.profileService.profile.person.name,
            lastname: this.profileService.profile.person.lastname,
            avatar_url: this.profileService.profile.person.avatar_url,
        };

        this.formGroup.enable();

        this.formGroup.markAsPristine();

        const lastInputData: any = last(data);

        const newStatus = (lastInputData?.opportunity_flow_form.status as ProcessStatus) || ProcessStatus.COMPLETED;

        if (this.inputs.size === 0) {
            this.formStatus.emit(newStatus);

            this.invianMessages.success('saved_changes.label');
            return;
        }

        if (newStatus !== this.inputs.get(Number(lastInputData?.id))?.opportunity_flow_form.status) {
            this.formStatus.emit(newStatus);
        }
        data.forEach((element) => {
            this.inputs.set(element.id, element);
        });

        this.invianMessages.success('saved_changes.label');
    }

    /**
     * handle the change of a input type SEMAPHORE
     * @param value : string - Value of the semaphore
     * @param formControlName : string - Name of the form control
     */
    public onSemaphoreChange(value: string, formControlName: string): void {
        if (this.formGroup.get(formControlName)?.value === value) {
            this.formGroup.get(formControlName)?.setValue(null);
        } else {
            this.formGroup.get(formControlName)?.setValue(value);
        }
        this.formGroup.get(formControlName)?.markAsDirty();
    }

    /**
     * Handle the modification of a input GPS type. Only for the text input.
     * @param event : Ubication - Ubication selected
     * @param formControlName : string - Name of the form control
     */
    public onSetUbication(event: Ubication, formControlName: string): void {
        this.formGroup.get(formControlName)?.setValue(`${event.latitude}, ${event.longitude}`);
        this.formGroup.get(formControlName)?.updateValueAndValidity();
        setTimeout(() => {
            this.formGroup.get(formControlName)?.markAsDirty();
        });
    }

    /**
     * Handle click on a file input, if it is a video, image or audio, it opens a dialog to show the file,
     * otherwise it opens a new window with the file
     * @param inputId : number - Id of the input to show the file
     */
    public openDialogToShowFile(inputId: number): void {
        const fileData = this.fileDataMap.get(inputId);

        if (!fileData) return;

        if (fileData.type === FileTypes.video) {
            Files.getVideoDimensions(fileData.video_url!).then((dimensions) => {
                const dialogParams = getSizeDialog(dimensions);
                this.invianMediaDialog.open(fileData, dialogParams);
            });
            return;
        }

        if (fileData.type === FileTypes.image) {
            Files.getImageDimensions(fileData.image_url!).then((dimensions) => {
                const dialogParams = getSizeDialog(dimensions);
                this.invianMediaDialog.open(fileData, dialogParams);
            });
            return;
        }

        if (fileData.type === FileTypes.audio) {
            this.invianMediaDialog.open(fileData);
            return;
        }

        if (!fileData.originalUrl) return;

        const newWindow = window.open(fileData.originalUrl, '_blank');
        if (newWindow) {
            newWindow.opener = null;
        }
    }

    /**
     * Set the value of the input to null and mark it as dirty
     * @param inputId : number - Id of the input to remove the file
     */
    public removeFile(inputId: number): void {
        this.formGroup.get(inputId.toString())?.setValue(null);
        this.formGroup.get(inputId.toString())?.markAsDirty();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get template
     */
    private getFormInputs(): void {
        if (!this.opportunityFlowFormId) return;
        this.loading['inputs'] = true;
        this.oportunitiesFlows
            .getFlowFormInputs({
                opportunities_flows_forms: this.opportunityFlowFormId,
                paginate: false,
                sort: {
                    position: SortDirection.ASC,
                },
            })
            .subscribe({
                next: (response) => {
                    if (response.data.length === 0) {
                        this.isRequired.emit(false);
                        this.loading['inputs'] = false;
                        return;
                    }

                    const higherUpdatedAt = maxBy(response.data, 'updated.at');

                    if (higherUpdatedAt) {
                        this.userAction = {
                            id: higherUpdatedAt.updated.id,
                            date: higherUpdatedAt.updated.at,
                            name: higherUpdatedAt.updated.name,
                            lastname: higherUpdatedAt.updated.lastname,
                            avatar_url: higherUpdatedAt.updated.avatar_url,
                        };
                    }

                    this.setFields(response.data);
                },
                error: () => {
                    this.loading['inputs'] = false;
                },
            });
    }

    /**
     * Get validators
     */
    private getValidators(input: OpportunityFlowFormInput): ValidatorFn[] | null {
        if (!input) return null;

        const formValidators = [];

        if (input.required) {
            formValidators.push(Validators.required);
        }

        if (input.input.options.start) {
            formValidators.push(Validators.min(input.input.options.start));
        }

        if (input.input.options.end) {
            formValidators.push(Validators.max(input.input.options.end));
        }

        if (input.input.type === SettingsInputType.GPS) {
            formValidators.push(InvianValidators.googleMapsPointValidator());
        }

        return formValidators;
    }

    /**
     * Parse the value store in the database to the value that the input needs.
     * In case of GPS, it returns the string with the latitude and longitude separated by a comma.
     * In case of file, loads the file to obtain the file object.
     * In case of other types, it returns the value as it is.
     * @param value : string | number | boolean | string[] | number[] | null - Value to parse
     * @param inputType : SettingsInputType - Type of the input
     * @param filename : string - Name of the file
     * @returns
     */
    private parseValueForInput(
        value: string | number | boolean | string[] | number[] | null,
        inputType: SettingsInputType,
        filename?: string
    ): Observable<null | string | number | boolean | string[] | number[] | File> {
        if (value === null) return of(null);

        if (inputType === SettingsInputType.GPS) {
            const [latitude, longitude] = value as number[];
            this.latitude = latitude;
            this.longitude = longitude;
            return of((value as number[]).join(', '));
        }

        if (isFileType(inputType)) {
            return Files.urlToBlob(value as string).pipe(
                switchMap((blob: Blob) => {
                    const file = new File([blob], filename ?? 'file', {
                        type: blob.type,
                    });
                    return of(file);
                }),
                catchError(() => {
                    return of(null);
                })
            );
        }

        return of(value);
    }

    /**
     * Determines if there is an required input to set the form as required.
     * Pick every field value, transform it, creates a controller for it and then adds it to the form group.
     * Store the file data to be able to show the file store.
     * @param fields : OpportunityFlowFormInput[] - Fields to set
     */
    private setFields(fields?: OpportunityFlowFormInput[]): void {
        if (!fields) return;
        let isRequired = false;

        const requests$: Observable<null | string | number | boolean | string[] | number[] | File>[] = [];

        fields.forEach((field) => {
            if (field.input.required && !isRequired) {
                isRequired = true;
            }

            requests$.push(this.parseValueForInput(field.value, field.input.type, field.input.name));
        });

        this.isRequired.emit(isRequired);

        forkJoin(requests$).subscribe({
            next: (values) => {
                values.forEach((value, index) => {
                    this.formGroup.setControl(
                        fields[index].id.toString(),
                        new FormControl(
                            {
                                value,
                                disabled: !fields[index].input.enabled || this.disabledReason !== null,
                            },
                            this.getValidators(fields[index])
                        )
                    );
                    this.inputs.set(fields[index].id, fields[index]);

                    if (isFileType(fields[index].input.type) && value) {
                        Files.readFile(value as File).subscribe({
                            next: (response) => {
                                const fileData = this.setFileData(response, (value as File).type, 'm');
                                this.fileDataMap.set(fields[index].id, {
                                    ...fileData,
                                    originalUrl: BaseUrl.format(fields[index].value as string),
                                });
                            },
                        });
                    }

                    this.inputs = cloneDeep(this.inputs);
                    this.loading['inputs'] = false;
                });
                this.formGroup.markAsPristine();

                if (this.shouldBeDisabled()) {
                    this.formGroup.disable();
                } else {
                    this.formGroup.enable();
                }
            },
        });
    }

    /**
     * Gets the necessary parameters from the file
     */
    private setFileData(path: string, type: string, size?: keyof typeof ImageSizes): FileData {
        const fileData = new FileData();
        const isNative = BaseUrl.isBase64(path);

        fileData.type = Files.getTypeOfMimeType(type);
        if (isNative) {
            fileData.image_url = path || '';
            fileData.video_url = path || '';
            return fileData;
        }

        let imageFullPath = '';

        switch (fileData.type) {
            case FileTypes.image:
                imageFullPath = BaseUrl.format(Images.resize(path, size));

                fileData.image_url = imageFullPath;
                break;
            case FileTypes.audio:
                fileData.video_url = BaseUrl.format(path);
                break;
            case FileTypes.video:
                fileData.video_url = BaseUrl.format(path);
                fileData.image_url = BaseUrl.format(Images.resize(Files.setExtension(path, '.jpg'), size));
                fileData.gif_url = BaseUrl.format(Files.setExtension(path, '.gif'));
                break;
            case FileTypes.html:
                fileData.image_url = BaseUrl.format(Files.htmltoImage(path));
                fileData.safe_url = this.domSanitizer.bypassSecurityTrustResourceUrl(BaseUrl.format(path));
                break;
            default:
                fileData.safe_url = this.domSanitizer.bypassSecurityTrustResourceUrl(BaseUrl.format(path));
                break;
        }

        return fileData;
    }

    /**
     * Get the verified user action
     */
    public get verifiedUserAction(): any | null {
        if (!this.formData?.verified) return null;

        return {
            id: this.formData.verified.id,
            date: this.formData.verified.at,
            name: this.formData.verified.name,
            lastname: this.formData.verified.lastname,
            avatar_url: this.formData.verified.avatar_url,
        };
    }
}
