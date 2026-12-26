// Calls between the Company parts (customers, business, records).
// Each part publishes its functions here; callers use `parts.business?.x()` because a part may
// not have started yet. This replaces the window.Company* globals inside the module.
export const parts = { customers: null, business: null, records: null };
