import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { FuseConfigService } from '@fuse/services/config/config.service';
import { FuseConfig } from '@fuse/services/config/config.types';
import { generatePalette } from '@shared/functions/generate-palette';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class BrandingService {
    /**
     * Constructor
     */
    constructor(
        private http: HttpClient,
        private fuseConfigService: FuseConfigService
    ) {}

    getBrands<T>(clientId: number, id: number): Observable<ResponseI<T>> {
        const endpoint = `clients/${clientId}/brands/${id}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    updateBrands<T, M>(clientId: number, id: number, data: T): Observable<ResponseI<M>> {
        const endpoint = `clients/${clientId}/brands/${id}`;
        return this.http.put<ResponseI<M>>(endpoint, data);
    }

    uploadLogo<T>(data: FormData): Observable<ResponseI<T>> {
        const endpoint = `${environment.uploadsUrl}/client/brand/logo`;
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    uploadIcon<T>(data: FormData): Observable<ResponseI<T>> {
        const endpoint = `${environment.uploadsUrl}/client/brand/icon`;
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    uploadBackground<T>(data: FormData): Observable<ResponseI<T>> {
        const endpoint = `${environment.uploadsUrl}/client/brand/bg`;
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    updateLayoutColor(value?: string): void {
        if (!value) return;

        const paletes = generatePalette(value);

        const css = `
            .theme-client {
                --fuse-primary-50: ${paletes[0][50]};
                --fuse-primary-50-rgb: ${paletes[1][50]};
                --fuse-primary-100: ${paletes[0][100]};
                --fuse-primary-100-rgb: ${paletes[1][100]};
                --fuse-primary-200: ${paletes[0][200]};
                --fuse-primary-200-rgb: ${paletes[1][200]};
                --fuse-primary-300: ${paletes[0][300]};
                --fuse-primary-300-rgb: ${paletes[1][300]};
                --fuse-primary-400: ${paletes[0][400]};
                --fuse-primary-400-rgb: ${paletes[1][400]};
                --fuse-primary-500: ${paletes[0][500]};
                --fuse-primary-500-rgb: ${paletes[1][500]};
                --fuse-primary-600: ${paletes[0][600]};
                --fuse-primary-600-rgb: ${paletes[1][600]};
                --fuse-primary-700: ${paletes[0][700]};
                --fuse-primary-700-rgb: ${paletes[1][700]};
                --fuse-primary-800: ${paletes[0][800]};
                --fuse-primary-800-rgb: ${paletes[1][800]};
                --fuse-primary-900: ${paletes[0][900]};
                --fuse-primary-900-rgb: ${paletes[1][900]};
                --fuse-primary-950: ${paletes[0][950]};
                --fuse-primary-950-rgb: ${paletes[1][950]};
                --fuse-primary: ${paletes[0][600]};
                --fuse-primary-rgb: ${paletes[1][600]};
                --fuse-on-primary-50: ${paletes[0][900]};
                --fuse-on-primary-50-rgb: ${paletes[1][900]};
                --fuse-on-primary-100: ${paletes[0][900]};
                --fuse-on-primary-100-rgb: ${paletes[1][900]};
                --fuse-on-primary-200: ${paletes[0][900]};
                --fuse-on-primary-200-rgb: ${paletes[1][900]};
                --fuse-on-primary-300: ${paletes[0][900]};
                --fuse-on-primary-300-rgb: ${paletes[1][900]};
                --fuse-on-primary-400: ${paletes[0][900]};
                --fuse-on-primary-400-rgb: ${paletes[1][900]};
                --fuse-on-primary-500: #ffffff;
                --fuse-on-primary-500-rgb: 255, 255, 255;
                --fuse-on-primary-600: #ffffff;
                --fuse-on-primary-600-rgb: 255, 255, 255;
                --fuse-on-primary-700: #ffffff;
                --fuse-on-primary-700-rgb: 255, 255, 255;
                --fuse-on-primary-800: #ffffff;
                --fuse-on-primary-800-rgb: 255, 255, 255;
                --fuse-on-primary-900: #ffffff;
                --fuse-on-primary-900-rgb: 255, 255, 255;
                --fuse-on-primary-950: #ffffff;
                --fuse-on-primary-950-rgb: 255, 255, 255;
                --fuse-on-primary: #ffffff;
                --fuse-on-primary-rgb: 255, 255, 255;
            }
        `;
        // Check if the element exists
        const styleExists = document.getElementById('theme-client');

        // If the element exists, remove it from the head
        if (styleExists) {
            styleExists.parentNode!.removeChild(styleExists);
        }

        // If the element does not exist, create it and add it to the head
        const head = document.getElementsByTagName('head')[0];
        const style = document.createElement('style');
        style.type = 'text/css';
        style.setAttribute('id', 'theme-client');
        style.appendChild(document.createTextNode(css));
        head.appendChild(style);

        // set the new class as theme
        this.fuseConfigService.config = { theme: 'theme-client' } as FuseConfig;
    }

    updateColorMode(value?: string): void {
        if (!value) return;
        this.fuseConfigService.config = { scheme: value } as FuseConfig;
    }

    updateLayoutStyle(value?: string): void {
        if (!value) return;
        this.fuseConfigService.config = { layout: value } as FuseConfig;
    }

    updateTheme(value?: string): void {
        if (!value) return;
        this.fuseConfigService.config = { theme: value } as FuseConfig;
    }
}
