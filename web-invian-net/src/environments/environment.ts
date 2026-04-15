// This file can be replaced during build by using the `fileReplacements` array.
// `ng build` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
    production: false,
    environmentType: 'development',
    apiUrl: 'https://dev-api.viiamanager.com',
    baseFileUrl: 'https://s3.amazonaws.com',
    lambdaUrl: 'https://dev-lambda.viiamanager.com',
    mercadoohUrl: 'https://dev-api.mercadooh.com',
    uploadsUrl: 'https://dev-uploads.viiamanager.com',
    webSocketUrl: 'wss://dev-ws.viiamanager.com',
    webUrl: 'https://dev-web.invian.com',
    oldWebUrl: 'https://dev-web.viiamanager.com',
    googleMapsApiKey: 'AIzaSyAytC_TusuhG7kpNQ19hMrCzXDIUjd307o',
    webVersion: '3.0.0',
};

/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/plugins/zone-error';  // Included with Angular CLI.
