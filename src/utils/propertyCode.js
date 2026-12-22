// Property display code — EMR-00001 (derived from auto-increment id).
// Single source of truth on the admin client; server uses helpers/common.js.
export const propertyCode = (id) =>
    id === null || id === undefined || id === "" ? "" : `EMR-${String(id).padStart(5, "0")}`;

export default propertyCode;
