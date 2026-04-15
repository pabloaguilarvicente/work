import { environment } from '@environment';
import { Version } from '@fuse/version/version';

export const INVIAN_VERSION = new Version(environment.webVersion).full;
