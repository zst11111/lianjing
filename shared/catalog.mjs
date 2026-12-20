// Shared by the browser bundle and the dependency-free store server.
export const photoLimitMB = 15;
export const photoLimitBytes = photoLimitMB * 1024 * 1024;
export const imageKeys = ['main', 'detail', 'extra'];
export const productKeys = ['id', 'name', 'code', ...imageKeys];
