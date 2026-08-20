/**
 * API base URL for the mobile app (HTTP endpoint — NOT the PHP folder path).
 *
 * Controllers live on disk at:
 *   SPFCustomerAPI/app/Modules/CustomerApi/Controllers/
 * but the app must call the routed URL prefix:
 *   .../api/v1/customer
 *
 * Examples (root .htaccess rewrites to public/ on Apache):
 *   Live:  https://smartprismfincap.in/SPFCustomerAPI/api/v1/customer
 *   Local: http://localhost/SPFCustomerAPI/api/v1/customer
 *   Phone: http://192.168.x.x/SPFCustomerAPI/api/v1/customer
 */
export const API_BASE_URL = 'https://smartprismfincap.in/SPFCustomerAPI/api/v1/customer';

export const TIMEOUT_MS = 15000;
