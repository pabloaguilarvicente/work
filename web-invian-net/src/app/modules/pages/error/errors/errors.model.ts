/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpErrorResponse, HttpRequest } from '@angular/common/http';
import { environment } from '@environment';
import { INVIAN_VERSION } from '@invian/version';
import { Methods } from '@shared/models/navigation.model';
import { URIHelper } from '@shared/models/uri-helper';
import { isArray, isObject, replace } from 'lodash-es';

export interface ErrorData {
    id?: number;
    path: string;
    web_service: string;
    web_version: string;
    method: string;
    request: ErrorPostRequest;
    response: any;
    response_status_code: number;
}

interface ErrorPostRequest {
    domain: string;
    headers: any;
    query: any;
    body: any;
}

export function prepareErrorData(
    request: HttpRequest<any>,
    requestUrl: URL,
    routerUrl: string,
    error: HttpErrorResponse
): ErrorData {
    const errorData: ErrorData = {
        web_service: `${environment.webUrl}${routerUrl}`,
        web_version: INVIAN_VERSION,
        path: requestUrl.pathname,
        method: request.method,
        request: {
            domain: request.url,
            headers: request.headers.keys().map((key) => ({ [key]: request.headers.get(key) })),
            query: new URIHelper().decodeURIParams(replace(requestUrl.search, '?', '')),
            body: request.body,
        },
        response: error.error || error.message,
        response_status_code: error.status || 500,
    };

    return errorData;
}

export interface ExcludeRule {
    path?: string;
    paths?: string[];
    request?: string;
    requests?: string[];
    methods?: Methods[];
    errors?: number[];
}

type ErrorMessage = Record<string, string | string[]>;

export function prepareDataErrorMessage(data: any): string {
    let errorMessage = '';

    if (data) {
        if (isArray(data)) {
            errorMessage += `<ul>`;

            data.forEach((item: any) => {
                errorMessage += `<li class="flex flex-row gap-1 items-start"><div class="h-1.5 w-1.5 mt-2 rounded-full bg-error-500"></div><p>${formatValue(item)}<p></li>`;
            });

            errorMessage += `</ul>`;
        } else if (isObject(data)) {
            errorMessage += `<ul>`;

            const errorData = data as ErrorMessage;

            Object.entries(errorData).forEach(([key, value]) => {
                errorMessage += `<li class="flex flex-row gap-1 items-center"><div class="h-1.5 w-1.5 rounded-full bg-error-500"></div><span class="font-medium">${key}:</span> ${formatValue(value)}</li>`;
            });

            errorMessage += `</ul>`;
        }
    }

    return errorMessage;
}

export function prepareDataErrorMessageFlat(data: any): string {
    let errorMessage = '';

    if (data) {
        if (isArray(data)) {
            errorMessage += data.map((item: any) => `- ${formatValueFlat(item)}`).join('\n');
        } else if (isObject(data)) {
            const errorData = data as ErrorMessage;
            errorMessage += Object.entries(errorData)
                .map(([key, value]) => `${key}: ${formatValueFlat(value)}`)
                .join('\n');
        } else {
            errorMessage = String(data);
        }
    }

    return errorMessage;
}

function formatValue(value: any): string {
    if (isArray(value)) return value.join(', ');
    if (isObject(value))
        return Object.entries(value)
            .map(([key, item]) => `<span class="font-medium">${key}:</span> ${item}`)
            .join(', ');
    return String(value);
}

function formatValueFlat(value: any): string {
    if (isArray(value)) return value.join(', ');
    if (isObject(value))
        return Object.entries(value)
            .map(([key, item]) => `${key}: ${item}`)
            .join(', ');
    return String(value);
}

export function prepareEnvironmentErrorMessage(status: number, endpoint: string): string {
    const currentEnviroment = getEnvironmentType();
    return `<p class="text-error-400 text-sm font-light">${currentEnviroment}${status}: ${endpoint}</p>`;
}

/**
 * Get current enviroment
 */
export function getEnvironmentType(): string {
    let currentEnviroment = '';

    switch (environment.environmentType) {
        case 'development':
            currentEnviroment = 'DEV';
            break;
        case 'testing':
            currentEnviroment = 'TEST';
            break;
        default:
            currentEnviroment = '';
            break;
    }

    return currentEnviroment;
}
