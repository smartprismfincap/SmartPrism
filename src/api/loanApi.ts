import api from './client';

export const getLoans = () =>
  api.get('/loans');

export const getLoanDetail = (applicationCode: string) =>
  api.get(`/loans/${applicationCode}`);

export const getLoanSchedule = (applicationCode: string) =>
  api.get(`/loans/${applicationCode}/schedule`);

export const getReceipts = (applicationCode: string) =>
  api.get(`/loans/${applicationCode}/receipts`);
