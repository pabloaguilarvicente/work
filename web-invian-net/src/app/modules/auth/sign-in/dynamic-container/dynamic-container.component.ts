/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass, NgStyle } from '@angular/common';
import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { environment } from '@environment';
import { fuseAnimations } from '@fuse/animations';
import { Files } from '@invian/components/media-files/media-files.models';
import { Post } from '@modules/auth/sign-in/dynamic-container/dynamic-container.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { GeneralService } from '@shared/services/general.service';
import { cloneDeep } from 'lodash-es';

@Component({
    selector: 'app-dynamic-container',
    templateUrl: './dynamic-container.component.html',
    styleUrls: ['./dynamic-container.component.scss'],
    animations: fuseAnimations,
    imports: [NgClass, NgStyle, MatButtonModule, MatIconModule, TranslateModule],
})
export class DynamicContainerComponent implements OnInit, OnChanges {
    public hideDefaultContainers = {
        mediaOwner: false,
        advertiser: true,
    };

    private currentContent: Element[] = [];
    private currentImages: Element[] = [];
    private intervalSetup = false;
    private typeIndex = 0;

    public apps = [
        {
            id: 'play_store',
            url: 'https://play.google.com/store/apps/details?id=com.invian.invian',
            label: 'play store',
            title: 'Play Store',
        },
        {
            id: 'apple_store',
            url: 'https://apps.apple.com/pe/app/invian/id1659691857',
            label: 'apple store',
            title: 'Apple Store',
        },
    ];

    public applicationUrl = '';

    public currentBlogStyle?: any = { background: 'none', color: 'white' };
    public currentPostIndex = 0;

    public isLoading = true;
    public posts: Post[] = [];
    public type: string | null = 'modern-blog';

    @Input() isMediaOwner = true;

    /**
     * constructor
     */
    constructor(
        private generalService: GeneralService,
        private translateService: TranslateService
    ) {
        this.getApplicationUrl();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getPosts();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('isMediaOwner' in changes) {
            if (this.isMediaOwner) {
                this.hideDefaultContainers.mediaOwner = false;
                this.hideDefaultContainers.advertiser = true;
                setTimeout(() => {
                    if (this.posts.length > 0) {
                        this.hideDefaultContainers.mediaOwner = true;
                        this.fadeInOutAnimation();
                    }
                }, 10000);
            } else {
                this.hideDefaultContainers.mediaOwner = true;
                this.hideDefaultContainers.advertiser = false;
                setTimeout(() => {
                    if (this.posts.length > 0) {
                        this.hideDefaultContainers.advertiser = true;
                        this.fadeInOutAnimation();
                    }
                }, 10000);
            }
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getApplicationUrl(): void {
        const type = environment.environmentType;

        switch (type) {
            case 'development':
                this.applicationUrl = environment.baseFileUrl + '/viia-software-dev/V6/InstallViiA.exe';
                break;
            case 'testing':
                this.applicationUrl = environment.baseFileUrl + '/viia-software-test/V6/InstallViiA.exe';
                break;
            default:
                this.applicationUrl = environment.baseFileUrl + '/viia-software/V6/InstallViiA.exe';
        }
    }

    private getPosts(): void {
        const lang = this.translateService.currentLang;
        const route = 'https://www.invian.net/' + lang + '/post-list-json/';
        this.generalService.getService(route).subscribe({
            next: (data: any) => {
                this.posts = data;
                this.preloadImages().then(() => {
                    this.getRandomStyle();
                });
            },
        });
    }

    private preloadImages(): Promise<void[]> {
        const promises: Promise<void>[] = [];

        for (const post of this.posts) {
            if (post.thumbnail) {
                const promise = new Promise<void>((resolve, reject) => {
                    const image = new Image();
                    image.onload = () => resolve();
                    image.onerror = () => reject();
                    image.src = post.thumbnail;
                });
                promises.push(promise);
            }
        }

        return Promise.all(promises);
    }

    private getRandomStyle() {
        const animations = ['transfer-blog', 'basic-blog', 'modern-blog', 'transfer-two-blog'];
        this.type = animations[Math.floor(Math.random() * animations.length)];
    }

    private fadeInOutAnimation() {
        const animationDuration = 15000;
        let imageClass = '';
        let contentClass = '';

        switch (this.type) {
            case 'basic-blog':
                this.currentBlogStyle!['color'] = 'black';
                imageClass = '.basic-images';
                contentClass = '.basic-content';
                break;
            case 'modern-blog':
                this.currentBlogStyle!['color'] = 'white';
                imageClass = '.modern-images';
                contentClass = '.modern-content';
                break;
            case 'transfer-blog':
                imageClass = '.transfer-images';
                contentClass = '.transfer-content';
                break;
            case 'transfer-two-blog':
                imageClass = '.transfer-two-images';
                contentClass = '.transfer-two-content';
                break;
            default:
                break;
        }

        this.getRandomColor();
        const images = Array.from(document.querySelectorAll(imageClass));
        const content = Array.from(document.querySelectorAll(contentClass));

        this.currentImages = images;
        this.currentContent = content;
        this.isLoading = false;

        if (!this.intervalSetup) {
            this.intervalSetup = true;
            setInterval(() => {
                this.currentPostIndex = (this.currentPostIndex + 1) % this.posts.length;

                this.fadeInOutAnimation();
                this.getRandomStyle();
            }, animationDuration);
        }
    }

    private getRandomColor() {
        const colores: any[] = [
            { background: '#c19b69', color: 'white' },
            { background: '#d5d5d5', color: 'black' },
        ];
        const indiceAleatorio: number = Math.floor(Math.random() * colores.length);
        this.currentBlogStyle = cloneDeep(colores[indiceAleatorio]);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public nextAnimation() {
        this.currentPostIndex = (this.currentPostIndex + 1) % this.posts.length;
        this.fadeInOutAnimation();
        this.getRandomStyle();
    }

    public previousAnimation() {
        this.currentPostIndex = (this.currentPostIndex - 1 + this.posts.length) % this.posts.length;
        this.fadeInOutAnimation();
        this.getRandomStyle();
    }

    public goLink(): void {
        Files.open(this.posts[this.currentPostIndex]?.permalink);
    }
}
